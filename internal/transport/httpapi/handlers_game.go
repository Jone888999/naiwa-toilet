package httpapi

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"naiwa/internal/service"
)

type checkinRequest struct {
	ToiletID string   `json:"toiletId"`
	Rating   int      `json:"rating"`
	Tags     []string `json:"tags"`
	Text     string   `json:"text"`
}

type favoriteRequest struct {
	ToiletID string `json:"toiletId"`
}

type navigationRequest struct {
	ToiletID string `json:"toiletId"`
}

type petCareRequest struct {
	Action string `json:"action"`
}

type petShopRequest struct {
	Item string `json:"item"`
}

type petRenameRequest struct {
	Name string `json:"name"`
}

type postCreateRequest struct {
	Text string `json:"text"`
}

func (s *Server) handleCheckin(c *gin.Context) {
	user := currentUser(c)
	var req checkinRequest
	if err := bindJSON(c, &req); err != nil {
		fail(c, service.Invalid(err.Error()))
		return
	}
	action, err := s.svc.Checkin(user.ID, service.CheckinInput{
		ToiletID: req.ToiletID, Rating: req.Rating, Tags: req.Tags, Text: req.Text,
	})
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusCreated, action)
}

func (s *Server) handleFavorite(c *gin.Context) {
	user := currentUser(c)
	var req favoriteRequest
	if err := bindJSON(c, &req); err != nil {
		fail(c, service.Invalid(err.Error()))
		return
	}
	action, err := s.svc.ToggleFavorite(user.ID, req.ToiletID)
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, action)
}

func (s *Server) handleReviewLike(c *gin.Context) {
	user := currentUser(c)
	action, err := s.svc.LikeReview(user.ID, c.Param("id"))
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, action)
}

func (s *Server) handleTaskClaim(c *gin.Context) {
	user := currentUser(c)
	action, err := s.svc.ClaimTask(user.ID, c.Param("id"))
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, action)
}

func (s *Server) handleNavigation(c *gin.Context) {
	user := currentUser(c)
	var req navigationRequest
	if err := bindJSON(c, &req); err != nil {
		fail(c, service.Invalid(err.Error()))
		return
	}
	action, err := s.svc.RecordNavigation(user.ID, req.ToiletID)
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, action)
}

func (s *Server) handleShare(c *gin.Context) {
	user := currentUser(c)
	action, err := s.svc.RecordShare(user.ID)
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, action)
}

func (s *Server) handleRewardClaim(c *gin.Context) {
	user := currentUser(c)
	rewardID, err := service.ParseRewardID(c.Param("id"))
	if err != nil {
		fail(c, err)
		return
	}
	action, err := s.svc.ClaimReward(user.ID, rewardID)
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, action)
}

func (s *Server) handlePetCare(c *gin.Context) {
	user := currentUser(c)
	var req petCareRequest
	if err := bindJSON(c, &req); err != nil {
		fail(c, service.Invalid(err.Error()))
		return
	}
	action, err := s.svc.PetCare(user.ID, req.Action)
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, action)
}

func (s *Server) handlePetShop(c *gin.Context) {
	user := currentUser(c)
	var req petShopRequest
	if err := bindJSON(c, &req); err != nil {
		fail(c, service.Invalid(err.Error()))
		return
	}
	action, err := s.svc.PetShop(user.ID, req.Item)
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, action)
}

func (s *Server) handlePetRename(c *gin.Context) {
	user := currentUser(c)
	var req petRenameRequest
	if err := bindJSON(c, &req); err != nil {
		fail(c, service.Invalid(err.Error()))
		return
	}
	action, err := s.svc.RenamePet(user.ID, req.Name)
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, action)
}

func (s *Server) handlePostCreate(c *gin.Context) {
	user := currentUser(c)
	var req postCreateRequest
	if err := bindJSON(c, &req); err != nil {
		fail(c, service.Invalid(err.Error()))
		return
	}
	action, err := s.svc.CreatePost(user.ID, req.Text)
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusCreated, action)
}

func (s *Server) handlePostLike(c *gin.Context) {
	user := currentUser(c)
	action, err := s.svc.LikePost(user.ID, c.Param("id"))
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, action)
}
