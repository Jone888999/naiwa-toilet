package httpapi

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"

	"naiwa/internal/service"
)

type errorResponse struct {
	Error string `json:"error"`
}

func errInternal(message string) error { return service.Internal(message) }

// bindJSON decodes exactly one JSON object, rejects unknown fields and caps the
// body at 1 MiB. The original contract is preserved for the React client.
func bindJSON(c *gin.Context, dst any) error {
	if c.Request.Body == nil {
		return errors.New("请求体为空")
	}
	body := http.MaxBytesReader(c.Writer, c.Request.Body, 1<<20)
	decoder := json.NewDecoder(body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(dst); err != nil {
		return fmt.Errorf("请求格式不对: %w", err)
	}
	if err := decoder.Decode(&struct{}{}); err != io.EOF {
		return errors.New("请求体只能有一个 JSON 对象")
	}
	return nil
}

// fail maps a domain error to the HTTP status the client already understands.
func fail(c *gin.Context, err error) {
	kind, message := service.KindOf(err)
	status := http.StatusInternalServerError
	switch kind {
	case service.KindInvalid:
		status = http.StatusBadRequest
	case service.KindUnauthorized:
		status = http.StatusUnauthorized
	case service.KindForbidden:
		status = http.StatusForbidden
	case service.KindNotFound:
		status = http.StatusNotFound
	case service.KindConflict:
		status = http.StatusConflict
	case service.KindInternal:
		log.Printf("api error: %v", err)
	}
	c.JSON(status, errorResponse{Error: message})
}
