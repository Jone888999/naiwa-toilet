package httpapi_test

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"naiwa/internal/service"
	"naiwa/internal/store"
	"naiwa/internal/transport/httpapi"
)

type client struct {
	t      *testing.T
	base   string
	http   *http.Client
	cookie *cookiejar.Jar
}

func setup(t *testing.T) *client {
	t.Helper()
	dir := t.TempDir()
	webDir := filepath.Join(dir, "web")
	if err := os.MkdirAll(webDir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(webDir, "index.html"), []byte("<!doctype html><title>test</title>"), 0o644); err != nil {
		t.Fatal(err)
	}
	st, err := store.Open(filepath.Join(dir, "data", "naiwa.json"))
	if err != nil {
		t.Fatal(err)
	}
	server := httptest.NewServer(httpapi.New(service.New(st), webDir, false).Handler())
	t.Cleanup(server.Close)
	jar, _ := cookiejar.New(nil)
	return &client{t: t, base: server.URL, http: &http.Client{Jar: jar}, cookie: jar}
}

func (c *client) request(method, path string, body any) (int, []byte) {
	c.t.Helper()
	var reader io.Reader
	if body != nil {
		raw, err := json.Marshal(body)
		if err != nil {
			c.t.Fatal(err)
		}
		reader = bytes.NewReader(raw)
	}
	req, err := http.NewRequest(method, c.base+path, reader)
	if err != nil {
		c.t.Fatal(err)
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	resp, err := c.http.Do(req)
	if err != nil {
		c.t.Fatal(err)
	}
	defer resp.Body.Close()
	data, _ := io.ReadAll(resp.Body)
	return resp.StatusCode, data
}

func decodeProfile(t *testing.T, data []byte) *service.Action {
	t.Helper()
	var resp service.Action
	if err := json.Unmarshal(data, &resp); err != nil {
		t.Fatalf("bad response: %v\n%s", err, data)
	}
	return &resp
}

func TestLoginCheckinLikesAvatarAndPet(t *testing.T) {
	c := setup(t)
	status, data := c.request(http.MethodPost, "/api/auth/login", map[string]string{
		"account": "shibajun", "password": "123456",
	})
	if status != http.StatusOK {
		t.Fatalf("login status %d: %s", status, data)
	}
	login := decodeProfile(t, data)
	if login.Profile == nil || login.Profile.User.Name != "拉屎大王" {
		t.Fatalf("unexpected login profile: %s", data)
	}
	if login.Profile.User.Stats.Reviews != 8 || login.Profile.User.Stats.Likes != 345 {
		t.Fatalf("unexpected seeded stats: %+v", login.Profile.User.Stats)
	}

	status, data = c.request(http.MethodGet, "/api/session", nil)
	if status != http.StatusOK {
		t.Fatalf("session status %d", status)
	}
	var session struct {
		Authenticated bool             `json:"authenticated"`
		Profile       *service.Profile `json:"profile"`
	}
	if err := json.Unmarshal(data, &session); err != nil || !session.Authenticated || session.Profile == nil {
		t.Fatalf("bad session: %v %s", err, data)
	}
	if len(session.Profile.User.Favorites) != 3 {
		t.Fatalf("expected 3 seeded favorites: %+v", session.Profile.User.Favorites)
	}

	status, data = c.request(http.MethodPost, "/api/favorites", map[string]string{"toiletId": "t-library"})
	if status != http.StatusOK {
		t.Fatalf("favorite status %d: %s", status, data)
	}
	unfavorited := decodeProfile(t, data)
	if unfavorited.Profile == nil || len(unfavorited.Profile.User.Favorites) != 2 {
		t.Fatalf("favorite not removed: %s", data)
	}
	status, data = c.request(http.MethodPost, "/api/favorites", map[string]string{"toiletId": "t-library"})
	if status != http.StatusOK {
		t.Fatalf("re-favorite status %d: %s", status, data)
	}
	favorited := decodeProfile(t, data)
	if favorited.Profile == nil || len(favorited.Profile.User.Favorites) != 3 {
		t.Fatalf("favorite not added: %s", data)
	}

	status, data = c.request(http.MethodPost, "/api/checkins", map[string]any{
		"toiletId": "t-main", "rating": 5, "tags": []string{"有纸", "干净"},
		"text": "地面干净、纸量充足、镜子很亮，唯一的缺点是香得像酒店大堂。",
	})
	if status != http.StatusCreated {
		t.Fatalf("checkin status %d: %s", status, data)
	}
	checkin := decodeProfile(t, data)
	if checkin.Profile == nil || checkin.Profile.Level.Level != 5 || checkin.Profile.User.Intimacy != 800 {
		t.Fatalf("expected level 5 / 800 points, got %+v", checkin.Profile)
	}
	if checkin.Profile.User.Stats.Checkins != 13 || checkin.Profile.User.Stats.Reviews != 9 {
		t.Fatalf("stats not updated: %+v", checkin.Profile.User.Stats)
	}
	if len(checkin.Profile.Reviews) == 0 || checkin.Profile.Reviews[0].ToiletID != "t-main" {
		t.Fatalf("review not inserted: %+v", checkin.Profile.Reviews)
	}
	var mainBond *service.ToiletBondView
	for i := range checkin.Profile.ToiletBonds {
		if checkin.Profile.ToiletBonds[i].ToiletID == "t-main" {
			mainBond = &checkin.Profile.ToiletBonds[i]
		}
	}
	if mainBond == nil || mainBond.Intimacy != 88 || mainBond.Streak != 4 {
		t.Fatalf("toilet bond not updated: %+v", checkin.Profile.ToiletBonds)
	}
	if checkin.Profile.Pet.Points != 7 || checkin.Profile.Pet.DailyEarned != 3 {
		t.Fatalf("pet coins not earned: %+v", checkin.Profile.Pet)
	}
	if checkin.Profile.Pet.Exp != 540 {
		t.Fatalf("check-in must not grow pet for free: %+v", checkin.Profile.Pet)
	}

	status, data = c.request(http.MethodPost, "/api/tasks/checkin/claim", map[string]any{})
	if status != http.StatusOK {
		t.Fatalf("claim status %d: %s", status, data)
	}
	claimed := decodeProfile(t, data)
	if claimed.Profile == nil || claimed.Profile.User.Intimacy != 820 {
		t.Fatalf("task reward not applied: %s", data)
	}

	status, data = c.request(http.MethodPatch, "/api/me/avatar", map[string]string{"avatarId": "milk-poop-king"})
	if status != http.StatusOK {
		t.Fatalf("avatar status %d: %s", status, data)
	}
	avatar := decodeProfile(t, data)
	if avatar.Profile == nil || avatar.Profile.User.AvatarID != "milk-poop-king" {
		t.Fatalf("avatar not updated: %s", data)
	}

	status, data = c.request(http.MethodPost, "/api/pet/care", map[string]string{"action": "feed"})
	if status != http.StatusOK {
		t.Fatalf("pet care status %d: %s", status, data)
	}
	pet := decodeProfile(t, data)
	if pet.Profile == nil || pet.Profile.Pet.Exp <= 540 || pet.Profile.Pet.Inventory.Snack != 0 {
		t.Fatalf("pet care did not consume inventory: %s", data)
	}

	status, data = c.request(http.MethodPost, "/api/pet/shop", map[string]string{"item": "bubble"})
	if status != http.StatusOK {
		t.Fatalf("pet shop status %d: %s", status, data)
	}
	shopped := decodeProfile(t, data)
	if shopped.Profile == nil || shopped.Profile.Pet.Points != 6 || shopped.Profile.Pet.Inventory.Bubble != 2 {
		t.Fatalf("pet shop not applied: %s", data)
	}

	status, data = c.request(http.MethodPost, "/api/pet/care", map[string]string{"action": "clean"})
	if status != http.StatusOK {
		t.Fatalf("pet clean status %d: %s", status, data)
	}
	cleaned := decodeProfile(t, data)
	if cleaned.Profile == nil || cleaned.Profile.Pet.Inventory.Bubble != 1 {
		t.Fatalf("clean did not consume bubble: %s", data)
	}

	status, data = c.request(http.MethodPost, "/api/reviews/r1/like", map[string]any{})
	if status != http.StatusOK {
		t.Fatalf("like status %d: %s", status, data)
	}
	liked := decodeProfile(t, data)
	var r1Likes int
	if liked.Profile != nil {
		for _, review := range liked.Profile.Reviews {
			if review.ID == "r1" {
				r1Likes = review.Likes
			}
		}
	}
	if liked.Profile == nil || r1Likes != 129 {
		t.Fatalf("like not applied: %s", data)
	}

	status, data = c.request(http.MethodPost, "/api/navigation", map[string]string{"toiletId": "t-main"})
	if status != http.StatusOK {
		t.Fatalf("navigation status %d: %s", status, data)
	}
	navigation := decodeProfile(t, data)
	if navigation.Profile == nil || navigation.Profile.User.Intimacy != 830 || navigation.Gained != 10 {
		t.Fatalf("navigation reward not applied: %s", data)
	}

	status, data = c.request(http.MethodPost, "/api/rewards/1/claim", map[string]any{})
	if status != http.StatusOK {
		t.Fatalf("reward status %d: %s", status, data)
	}
	reward := decodeProfile(t, data)
	if reward.Profile == nil || !reward.Profile.Rewards[0].Claimed {
		t.Fatalf("reward not claimed: %s", data)
	}

	status, data = c.request(http.MethodPost, "/api/share", map[string]any{})
	if status != http.StatusOK {
		t.Fatalf("share status %d: %s", status, data)
	}

	status, data = c.request(http.MethodPost, "/api/posts", map[string]string{"text": "测试发布一条前湖厕所文学。"})
	if status != http.StatusCreated {
		t.Fatalf("post status %d: %s", status, data)
	}
	posted := decodeProfile(t, data)
	if posted.Profile == nil || len(posted.Profile.Posts) != 7 || posted.Profile.Posts[0].Text != "测试发布一条前湖厕所文学。" {
		t.Fatalf("post not prepended: %s", data)
	}

	status, data = c.request(http.MethodPost, "/api/reviews/r1/like", map[string]any{})
	if status != http.StatusOK {
		t.Fatalf("unlike status %d: %s", status, data)
	}
	unliked := decodeProfile(t, data)
	if unliked.Profile == nil || unliked.Profile.User.Stats.Likes != 345 {
		t.Fatalf("unlike stats wrong: %s", data)
	}

	status, data = c.request(http.MethodPatch, "/api/pet", map[string]string{"name": "小壳"})
	if status != http.StatusOK {
		t.Fatalf("pet rename status %d: %s", status, data)
	}
	renamed := decodeProfile(t, data)
	if renamed.Profile == nil || renamed.Profile.Pet.Name != "小壳" {
		t.Fatalf("pet rename failed: %s", data)
	}
}

func TestSameDayBondOnlyPaysOnce(t *testing.T) {
	c := setup(t)
	status, data := c.request(http.MethodPost, "/api/auth/login", map[string]string{"account": "shibajun", "password": "123456"})
	if status != http.StatusOK {
		t.Fatalf("login status %d: %s", status, data)
	}
	payload := map[string]any{"toiletId": "t-library", "rating": 5, "tags": []string{"有纸"}, "text": "第一次来图书馆二楼，窗边有风。"}
	status, data = c.request(http.MethodPost, "/api/checkins", payload)
	if status != http.StatusCreated {
		t.Fatalf("first checkin status %d: %s", status, data)
	}
	first := decodeProfile(t, data)
	var firstBond *service.ToiletBondView
	for i := range first.Profile.ToiletBonds {
		if first.Profile.ToiletBonds[i].ToiletID == "t-library" {
			firstBond = &first.Profile.ToiletBonds[i]
		}
	}
	if firstBond == nil || first.Profile.Pet.Points != 5 || first.Profile.Pet.DailyEarned != 1 {
		t.Fatalf("first checkin rewards wrong: %+v / %+v", firstBond, first.Profile.Pet)
	}
	status, data = c.request(http.MethodPost, "/api/checkins", payload)
	if status != http.StatusCreated {
		t.Fatalf("second checkin status %d: %s", status, data)
	}
	second := decodeProfile(t, data)
	var secondBond *service.ToiletBondView
	for i := range second.Profile.ToiletBonds {
		if second.Profile.ToiletBonds[i].ToiletID == "t-library" {
			secondBond = &second.Profile.ToiletBonds[i]
		}
	}
	if secondBond == nil || secondBond.Intimacy != firstBond.Intimacy || second.Profile.Pet.Points != first.Profile.Pet.Points {
		t.Fatalf("same-day checkin paid twice: %+v / %+v", secondBond, second.Profile.Pet)
	}
	if second.Profile.User.Intimacy-first.Profile.User.Intimacy != 10 {
		t.Fatalf("same-day head XP should be 10, got %d", second.Profile.User.Intimacy-first.Profile.User.Intimacy)
	}
	if !strings.Contains(second.Message, "今日该坑位亲密度已记录") {
		t.Fatalf("unexpected same-day message: %q", second.Message)
	}
}

func TestRegisterZodiacAndLogout(t *testing.T) {
	c := setup(t)
	status, data := c.request(http.MethodPost, "/api/auth/register", map[string]string{
		"account": "newbie", "nickname": "新厕友", "password": "abc12345",
		"birthday": "2004-08-01", "college": "信息工程学院",
	})
	if status != http.StatusCreated {
		t.Fatalf("register status %d: %s", status, data)
	}
	register := decodeProfile(t, data)
	if register.Profile == nil || register.Profile.User.Intimacy != 100 {
		t.Fatalf("bad register profile: %s", data)
	}
	if register.Profile.Zodiac == nil || register.Profile.Zodiac.ID != "monkey" {
		t.Fatalf("zodiac not computed: %s", data)
	}
	if register.Profile.Pet.Stage.Stage != 1 {
		t.Fatalf("expected egg stage: %+v", register.Profile.Pet)
	}

	status, data = c.request(http.MethodPost, "/api/auth/logout", map[string]any{})
	if status != http.StatusOK {
		t.Fatalf("logout status %d: %s", status, data)
	}
	status, data = c.request(http.MethodGet, "/api/me", nil)
	if status != http.StatusUnauthorized {
		t.Fatalf("expected 401 after logout, got %d: %s", status, data)
	}
}

func TestGuestAndValidation(t *testing.T) {
	c := setup(t)
	status, data := c.request(http.MethodPost, "/api/auth/guest", map[string]any{})
	if status != http.StatusCreated {
		t.Fatalf("guest status %d: %s", status, data)
	}
	guest := decodeProfile(t, data)
	if guest.Profile == nil || !guest.Profile.User.IsGuest {
		t.Fatalf("bad guest profile: %s", data)
	}
	status, _ = c.request(http.MethodPost, "/api/checkins", map[string]any{
		"toiletId": "missing", "rating": 5,
	})
	if status != http.StatusBadRequest {
		t.Fatalf("expected invalid toilet 400, got %d", status)
	}
	status, _ = c.request(http.MethodPatch, "/api/me/avatar", map[string]string{"avatarId": "frog-peace"})
	if status != http.StatusForbidden {
		t.Fatalf("expected locked avatar 403, got %d", status)
	}
}

func TestSessionCookieSecureBehindProxy(t *testing.T) {
	c := setup(t)
	body := strings.NewReader(`{"account":"shibajun","password":"123456"}`)
	req, err := http.NewRequest(http.MethodPost, c.base+"/api/auth/login", body)
	if err != nil {
		t.Fatal(err)
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Forwarded-Proto", "https")
	resp, err := c.http.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("login status %d", resp.StatusCode)
	}
	var session *http.Cookie
	for _, cookie := range resp.Cookies() {
		if cookie.Name == "naiwa_session" {
			session = cookie
		}
	}
	if session == nil {
		t.Fatal("session cookie missing")
	}
	if !session.Secure {
		t.Fatalf("session cookie must be Secure behind HTTPS: %+v", session)
	}
	if !session.HttpOnly {
		t.Fatalf("session cookie must stay HttpOnly: %+v", session)
	}
}

func TestHealthAndToilets(t *testing.T) {
	c := setup(t)
	status, data := c.request(http.MethodGet, "/api/health", nil)
	if status != http.StatusOK {
		t.Fatalf("health status %d: %s", status, data)
	}
	status, data = c.request(http.MethodGet, "/api/toilets", nil)
	if status != http.StatusOK {
		t.Fatalf("toilets status %d: %s", status, data)
	}
	var payload struct {
		Toilets    []map[string]any `json:"toilets"`
		Disclaimer string           `json:"disclaimer"`
	}
	if err := json.Unmarshal(data, &payload); err != nil || len(payload.Toilets) == 0 || payload.Disclaimer == "" {
		t.Fatalf("bad toilets payload: %v %s", err, data)
	}
}
