package httpapi

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func (s *Server) handleToilets(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"toilets":    s.svc.Toilets(),
		"disclaimer": s.svc.Disclaimer(),
	})
}

func (s *Server) handleZodiacs(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"zodiacs": s.svc.Zodiacs()})
}
