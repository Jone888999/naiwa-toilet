package security

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/binary"
	"errors"
)

const (
	saltBytes  = 16
	keyBytes   = 32
	iterations = 120_000
)

// HashPassword derives a PBKDF2-HMAC-SHA256 hash using only the standard library.
func HashPassword(password string) (salt, hash string, err error) {
	saltRaw := make([]byte, saltBytes)
	if _, err = rand.Read(saltRaw); err != nil {
		return "", "", err
	}
	key := pbkdf2([]byte(password), saltRaw, iterations, keyBytes)
	return base64.RawStdEncoding.EncodeToString(saltRaw), base64.RawStdEncoding.EncodeToString(key), nil
}

func VerifyPassword(password, saltEncoded, hashEncoded string) bool {
	saltRaw, err := base64.RawStdEncoding.DecodeString(saltEncoded)
	if err != nil {
		return false
	}
	expected, err := base64.RawStdEncoding.DecodeString(hashEncoded)
	if err != nil {
		return false
	}
	actual := pbkdf2([]byte(password), saltRaw, iterations, len(expected))
	return subtle.ConstantTimeCompare(expected, actual) == 1
}

// NewToken returns a URL-safe, 256-bit session token.
func NewToken() (string, error) {
	raw := make([]byte, 32)
	if _, err := rand.Read(raw); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(raw), nil
}

func RandomID(prefix string) (string, error) {
	raw := make([]byte, 8)
	if _, err := rand.Read(raw); err != nil {
		return "", err
	}
	return prefix + base64.RawURLEncoding.EncodeToString(raw), nil
}

// pbkdf2 implements RFC 8018's PBKDF2 with HMAC-SHA256.
func pbkdf2(password, salt []byte, iter, keyLen int) []byte {
	if iter <= 0 {
		iter = 1
	}
	prf := hmac.New(sha256.New, password)
	hashLen := prf.Size()
	blocks := (keyLen + hashLen - 1) / hashLen
	out := make([]byte, 0, blocks*hashLen)
	block := make([]byte, 4)
	for i := 1; i <= blocks; i++ {
		binary.BigEndian.PutUint32(block, uint32(i))
		prf.Reset()
		prf.Write(salt)
		prf.Write(block)
		u := prf.Sum(nil)
		t := make([]byte, len(u))
		copy(t, u)
		for n := 1; n < iter; n++ {
			prf.Reset()
			prf.Write(u)
			u = prf.Sum(nil)
			for j := range t {
				t[j] ^= u[j]
			}
		}
		out = append(out, t...)
	}
	return out[:keyLen]
}

var ErrEmpty = errors.New("empty credential")
