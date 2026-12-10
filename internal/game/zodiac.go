package game

import (
	"fmt"
	"time"
)

type Zodiac struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Chen     string `json:"chen"`
	Element  string `json:"element"`
	Trait    string `json:"trait"`
	Lucky    string `json:"lucky"`
	Image    string `json:"image"`
	Birth    string `json:"birth,omitempty"`
	NextHint string `json:"nextHint"`
}

var zodiacMeta = []Zodiac{
	{"rat", "鼠", "子鼠", "水", "机灵、会囤纸、总能在最后一格找到空位。", "幸运色：奶白；幸运方位：东南", "assets/zodiac/rat.webp", "", "记得把纸分给下一个需要的人。"},
	{"ox", "牛", "丑牛", "土", "稳、能憋、不轻易认输，是排队时最可靠的人。", "幸运色：麦黄；幸运方位：正南", "assets/zodiac/ox.webp", "", "今天适合把坑位让给更急的人。"},
	{"tiger", "虎", "寅虎", "木", "行动力强，看到厕所指示灯亮起就会冲。", "幸运色：橘红；幸运方位：东北", "assets/zodiac/tiger.webp", "", "冲之前先看路，别撞到刚拖完地的阿姨。"},
	{"rabbit", "兔", "卯兔", "木", "耳朵灵，能隔着走廊听见哪个隔间刚空出来。", "幸运色：薄荷绿；幸运方位：正东", "assets/zodiac/rabbit.webp", "", "轻一点关门，隔壁的人会感谢你。"},
	{"dragon", "龙", "辰龙", "土", "自带气场，连找厕所都像御驾亲征。", "幸运色：金黄；幸运方位：东南", "assets/zodiac/dragon.webp", "", "龙也有没纸的时候，记得自备。"},
	{"snake", "蛇", "巳蛇", "火", "安静、敏锐，擅长发现图书馆五楼的隐藏隔间。", "幸运色：墨绿；幸运方位：西南", "assets/zodiac/snake.webp", "", "窝太久会腿麻，记得站起来。"},
	{"horse", "马", "午马", "火", "跑得快，能从教学楼一路冲刺到二食堂。", "幸运色：焦糖；幸运方位：正南", "assets/zodiac/horse.webp", "", "冲刺前把手机拿稳，别掉坑里。"},
	{"goat", "羊", "未羊", "土", "温和、爱干净，是厕所文明大使候选人。", "幸运色：米白；幸运方位：西南", "assets/zodiac/goat.webp", "", "你值得一个没有水渍的坑位。"},
	{"monkey", "猴", "申猴", "金", "灵活、爱整活，能在隔间门板上写出厕所文学。", "幸运色：亮黄；幸运方位：西北", "assets/zodiac/monkey.webp", "", "写完记得擦掉，给后来者留点空白。"},
	{"rooster", "鸡", "酉鸡", "金", "准时、自律，连上厕所都有固定时间表。", "幸运色：正红；幸运方位：正西", "assets/zodiac/rooster.webp", "", "计划赶不上便意，别太较真。"},
	{"dog", "狗", "戌狗", "土", "忠诚、热心，是厕友群里的借纸第一响应人。", "幸运色：暖棕；幸运方位：西北", "assets/zodiac/dog.webp", "", "借纸可以，记得还。"},
	{"pig", "猪", "亥猪", "水", "松弛、有福气，能把任何一个坑位坐出家的感觉。", "幸运色：奶油；幸运方位：正北", "assets/zodiac/pig.webp", "", "舒服归舒服，别在里面睡着。"},
}

// Chinese New Year dates for the years most students were born, plus future users.
// Source: standard lunisolar calendar tables. Date format is YYYY-MM-DD.
var lunarNewYear = map[int]string{
	1980: "1980-02-16", 1981: "1981-02-05", 1982: "1982-01-25", 1983: "1983-02-13",
	1984: "1984-02-02", 1985: "1985-02-20", 1986: "1986-02-09", 1987: "1987-01-29",
	1988: "1988-02-17", 1989: "1989-02-06", 1990: "1990-01-27", 1991: "1991-02-15",
	1992: "1992-02-04", 1993: "1993-01-23", 1994: "1994-02-10", 1995: "1995-01-31",
	1996: "1996-02-19", 1997: "1997-02-07", 1998: "1998-01-28", 1999: "1999-02-16",
	2000: "2000-02-05", 2001: "2001-01-24", 2002: "2002-02-12", 2003: "2003-02-01",
	2004: "2004-01-22", 2005: "2005-02-09", 2006: "2006-01-29", 2007: "2007-02-18",
	2008: "2008-02-07", 2009: "2009-01-26", 2010: "2010-02-14", 2011: "2011-02-03",
	2012: "2012-01-23", 2013: "2013-02-10", 2014: "2014-01-31", 2015: "2015-02-19",
	2016: "2016-02-08", 2017: "2017-01-28", 2018: "2018-02-16", 2019: "2019-02-05",
	2020: "2020-01-25", 2021: "2021-02-12", 2022: "2022-02-01", 2023: "2023-01-22",
	2024: "2024-02-10", 2025: "2025-01-29", 2026: "2026-02-17", 2027: "2027-02-06",
	2028: "2028-01-26", 2029: "2029-02-13", 2030: "2030-02-03", 2031: "2031-01-23",
	2032: "2032-02-11", 2033: "2033-01-31", 2034: "2034-02-19", 2035: "2035-02-08",
}

func ZodiacForDate(raw string) (*Zodiac, error) {
	if raw == "" {
		return nil, nil
	}
	date, err := time.Parse("2006-01-02", raw)
	if err != nil {
		return nil, fmt.Errorf("生日格式应为 YYYY-MM-DD")
	}
	if date.Year() < 1900 || date.Year() > 2100 {
		return nil, fmt.Errorf("生日年份超出支持范围")
	}
	zodiacYear := date.Year()
	if cnyRaw, ok := lunarNewYear[date.Year()]; ok {
		cny, _ := time.Parse("2006-01-02", cnyRaw)
		if date.Before(cny) {
			zodiacYear--
		}
	}
	index := ((zodiacYear-4)%12 + 12) % 12
	item := zodiacMeta[index]
	item.Birth = raw
	return &item, nil
}

func AllZodiacs() []Zodiac {
	out := make([]Zodiac, len(zodiacMeta))
	copy(out, zodiacMeta)
	return out
}
