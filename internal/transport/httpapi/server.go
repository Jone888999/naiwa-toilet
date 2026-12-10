package httpapi

import (
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"naiwa/internal/service"
)

type Server struct {
	svc      *service.Service
	sessions *sessionStore
	webDir   string
	index    string
	started  time.Time
	engine   *gin.Engine
	dev      bool
	origins  map[string]bool
}

func New(svc *service.Service, webDir string, dev bool) *Server {
	if dev {
		gin.SetMode(gin.DebugMode)
	} else {
		gin.SetMode(gin.ReleaseMode)
	}
	s := &Server{
		svc:      svc,
		sessions: newSessionStore(),
		webDir:   webDir,
		index:    webDir + "/index.html",
		started:  time.Now(),
		dev:      dev,
		origins:  devOrigins(dev),
	}
	engine := gin.New()
	engine.HandleMethodNotAllowed = true
	engine.Use(gin.CustomRecovery(s.recover))
	engine.Use(s.accessLog())
	engine.Use(s.securityHeaders())
	engine.Use(s.sameOrigin())
	s.engine = engine
	s.routes()
	return s
}

func (s *Server) Handler() http.Handler { return s.engine }

func (s *Server) routes() {
	r := s.engine

	api := r.Group("/api")
	{
		api.GET("/health", s.handleHealth)
		api.GET("/session", s.handleSession)
		api.POST("/auth/register", s.handleRegister)
		api.POST("/auth/login", s.handleLogin)
		api.POST("/auth/guest", s.handleGuest)
		api.POST("/auth/logout", s.handleLogout)
		api.GET("/toilets", s.handleToilets)
		api.GET("/zodiacs", s.handleZodiacs)

		auth := api.Group("", s.requireAuth())
		{
			auth.GET("/me", s.handleMe)
			auth.PATCH("/me", s.handleUpdateMe)
			auth.PATCH("/me/avatar", s.handleAvatar)
			auth.POST("/checkins", s.handleCheckin)
			auth.POST("/favorites", s.handleFavorite)
			auth.POST("/reviews/:id/like", s.handleReviewLike)
			auth.POST("/tasks/:id/claim", s.handleTaskClaim)
			auth.POST("/navigation", s.handleNavigation)
			auth.POST("/share", s.handleShare)
			auth.POST("/rewards/:id/claim", s.handleRewardClaim)
			auth.POST("/pet/care", s.handlePetCare)
			auth.POST("/pet/shop", s.handlePetShop)
			auth.PATCH("/pet", s.handlePetRename)
			auth.POST("/posts", s.handlePostCreate)
			auth.POST("/posts/:id/like", s.handlePostLike)
		}
	}

	r.GET("/", s.serveIndex)
	r.HEAD("/", s.serveIndex)
	r.NoRoute(s.serveAssetOrApp)
}

func (s *Server) recover(c *gin.Context, recovered any) {
	log.Printf("panic: %v %s %s", recovered, c.Request.Method, c.Request.URL.Path)
	c.AbortWithStatusJSON(http.StatusInternalServerError, errorResponse{Error: "奶蛙滑倒了，请稍后再试"})
}
