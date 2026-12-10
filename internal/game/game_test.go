package game

import "testing"

func TestLevelThresholds(t *testing.T) {
	cases := []struct {
		points int
		level  int
		title  string
	}{
		{0, 1, "初来乍到"},
		{119, 1, "初来乍到"},
		{120, 2, "寻寻觅觅"},
		{520, 4, "飞沙走石"},
		{799, 4, "飞沙走石"},
		{800, 5, "喷射战士"},
		{1800, 7, "奶蛙守护者"},
	}
	for _, tc := range cases {
		got := LevelFor(tc.points)
		if got.Level != tc.level || got.Title != tc.title {
			t.Fatalf("points=%d got Lv%d %s", tc.points, got.Level, got.Title)
		}
	}
}

func TestZodiacAcrossLunarNewYear(t *testing.T) {
	cases := map[string]string{
		"2005-02-08": "monkey",
		"2005-02-09": "rooster",
		"2004-01-21": "goat",
		"2004-01-22": "monkey",
		"2024-02-09": "rabbit",
		"2024-02-10": "dragon",
	}
	for birthday, want := range cases {
		got, err := ZodiacForDate(birthday)
		if err != nil {
			t.Fatalf("%s: %v", birthday, err)
		}
		if got == nil || got.ID != want {
			t.Fatalf("%s: got %+v want %s", birthday, got, want)
		}
	}
	if _, err := ZodiacForDate("2005-13-40"); err == nil {
		t.Fatal("expected invalid date error")
	}
}

func TestPetStages(t *testing.T) {
	if stage := PetStageFor(0); stage.Stage != 1 {
		t.Fatalf("expected egg, got %+v", stage)
	}
	if stage := PetStageFor(540); stage.Stage != 4 {
		t.Fatalf("expected adult, got %+v", stage)
	}
	if stage := PetStageFor(900); stage.Stage != 5 {
		t.Fatalf("expected king, got %+v", stage)
	}
	if _, _, percent := PetLevelProgress(540); percent < 0 || percent > 100 {
		t.Fatalf("bad progress %d", percent)
	}
}
