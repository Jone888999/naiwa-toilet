package config

import (
	"flag"
	"os"
	"strings"
)

type Config struct {
	Addr     string
	WebDir   string
	DataPath string
	Dev      bool
}

// Load reads the same knobs the old server exposed, plus -dev for the Vite
// proxy. Explicit flags win over environment variables.
func Load() Config {
	addr := flag.String("addr", envOr("NAIWA_ADDR", "127.0.0.1:8090"), "HTTP 监听地址")
	webDir := flag.String("web", "", "前端构建产物目录（默认 frontend/dist，回退 web/）")
	dataPath := flag.String("data", envOr("NAIWA_DATA", "data/naiwa.json"), "JSON 数据文件")
	dev := flag.Bool("dev", envBool("NAIWA_DEV"), "开发模式：允许 Vite 代理来源")
	flag.Parse()

	cfg := Config{Addr: *addr, WebDir: *webDir, DataPath: *dataPath, Dev: *dev}
	if port := strings.TrimSpace(os.Getenv("PORT")); port != "" && !flagSet("addr") {
		cfg.Addr = "0.0.0.0:" + port
	}
	return cfg
}

func envOr(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}

func envBool(key string) bool {
	value := strings.ToLower(strings.TrimSpace(os.Getenv(key)))
	return value == "1" || value == "true" || value == "yes"
}

func flagSet(name string) bool {
	found := false
	flag.Visit(func(f *flag.Flag) {
		if f.Name == name {
			found = true
		}
	})
	return found
}
