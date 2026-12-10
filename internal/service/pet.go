package service

import (
	"errors"
	"strings"
	"unicode/utf8"

	"naiwa/internal/game"
	"naiwa/internal/model"
	"naiwa/internal/store"
)

func (s *Service) PetCare(userID, action string) (*Action, error) {
	result, valid := game.PetCare(action)
	item, itemOK := game.PetItemForAction(strings.ToLower(action))
	if !valid || !itemOK {
		return nil, Invalid("这个动作壳壳还不会")
	}

	var profile *Profile
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[userID]
		if current == nil {
			return store.ErrNotFound
		}
		stock := 0
		switch item.ID {
		case "snack":
			stock = current.PetInventory.Snack
		case "toy":
			stock = current.PetInventory.Toy
		case "bubble":
			stock = current.PetInventory.Bubble
		}
		if stock <= 0 {
			return errNoItem
		}
		switch item.ID {
		case "snack":
			current.PetInventory.Snack--
		case "toy":
			current.PetInventory.Toy--
		case "bubble":
			current.PetInventory.Bubble--
		}
		current.Pet.Exp += result.ExpDelta
		current.Pet.Hunger = game.Clamp(current.Pet.Hunger+result.HungerDelta, 0, 100)
		current.Pet.Mood = game.Clamp(current.Pet.Mood+result.MoodDelta, 0, 100)
		current.Pet.Clean = game.Clamp(current.Pet.Clean+result.CleanDelta, 0, 100)
		profile = buildProfile(db, current)
		return nil
	})
	if errors.Is(err, errNoItem) {
		return nil, Conflict("背包里没有" + item.Name + "，先去壳壳小卖部用便便币兑换")
	}
	if err != nil {
		return nil, Internal("照顾壳壳失败")
	}
	return &Action{Profile: profile, Gained: result.ExpDelta, Message: result.Message}, nil
}

func (s *Service) PetShop(userID, itemID string) (*Action, error) {
	item, valid := game.PetShopItem(itemID)
	if !valid {
		return nil, Invalid("小卖部没有这个物品")
	}
	var profile *Profile
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[userID]
		if current == nil {
			return store.ErrNotFound
		}
		if current.PetPoints < item.Cost {
			return errNoPoints
		}
		current.PetPoints -= item.Cost
		switch item.ID {
		case "snack":
			current.PetInventory.Snack++
		case "toy":
			current.PetInventory.Toy++
		case "bubble":
			current.PetInventory.Bubble++
		}
		profile = buildProfile(db, current)
		return nil
	})
	if errors.Is(err, errNoPoints) {
		return nil, Conflict("便便币不够。去不同厕所坚持打卡，坑位亲密度越高，赚得越多")
	}
	if err != nil {
		return nil, Internal("兑换失败")
	}
	return &Action{Profile: profile, Message: "兑换成功：" + item.Name + " ×1"}, nil
}

func (s *Service) RenamePet(userID, name string) (*Action, error) {
	name = strings.TrimSpace(name)
	if n := utf8.RuneCountInString(name); n < 1 || n > 8 {
		return nil, Invalid("宠物的名字要 1–8 个字")
	}
	var profile *Profile
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[userID]
		if current == nil {
			return store.ErrNotFound
		}
		current.Pet.Name = name
		profile = buildProfile(db, current)
		return nil
	})
	if err != nil {
		return nil, Internal("改名失败")
	}
	return &Action{Profile: profile, Message: "名字已经写在小窝门口了"}, nil
}

var (
	errNoItem   = errors.New("no item")
	errNoPoints = errors.New("no points")
)
