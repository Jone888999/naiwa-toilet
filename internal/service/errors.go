package service

import "errors"

// Kind classifies a domain error so the HTTP layer can map it to a status code
// without string matching. Message is always safe to show to the user.
type Kind int

const (
	KindInvalid Kind = iota
	KindUnauthorized
	KindForbidden
	KindNotFound
	KindConflict
	KindInternal
)

type Error struct {
	Kind    Kind
	Message string
}

func (e *Error) Error() string { return e.Message }

func Invalid(message string) error      { return &Error{KindInvalid, message} }
func Unauthorized(message string) error { return &Error{KindUnauthorized, message} }
func Forbidden(message string) error    { return &Error{KindForbidden, message} }
func NotFound(message string) error     { return &Error{KindNotFound, message} }
func Conflict(message string) error     { return &Error{KindConflict, message} }
func Internal(message string) error     { return &Error{KindInternal, message} }

// KindOf unwraps an error into its kind and user-facing message.
func KindOf(err error) (Kind, string) {
	var target *Error
	if errors.As(err, &target) {
		return target.Kind, target.Message
	}
	return KindInternal, "奶蛙滑倒了，请稍后再试"
}
