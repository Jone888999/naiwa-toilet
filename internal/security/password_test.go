package security

import "testing"

func TestPasswordRoundTrip(t *testing.T) {
	salt, hash, err := HashPassword("correct horse battery staple")
	if err != nil {
		t.Fatal(err)
	}
	if !VerifyPassword("correct horse battery staple", salt, hash) {
		t.Fatal("correct password should verify")
	}
	if VerifyPassword("wrong password", salt, hash) {
		t.Fatal("wrong password must not verify")
	}
}

func TestTokensUnique(t *testing.T) {
	a, err := NewToken()
	if err != nil {
		t.Fatal(err)
	}
	b, err := NewToken()
	if err != nil {
		t.Fatal(err)
	}
	if a == b || len(a) < 32 {
		t.Fatalf("bad tokens: %q %q", a, b)
	}
}
