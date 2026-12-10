package main

import (
	"context"
	"errors"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"naiwa/internal/config"
	"naiwa/internal/service"
	"naiwa/internal/store"
	"naiwa/internal/transport/httpapi"
)

func main() {
	cfg := config.Load()

	root, err := findRoot()
	if err != nil {
		// In a container both paths are passed as absolute flags, so a source
		// tree is not required to resolve them.
		if !filepath.IsAbs(cfg.WebDir) || !filepath.IsAbs(cfg.DataPath) {
			log.Fatal(err)
		}
		root = ""
	}
	webDir := resolveWebDir(root, cfg.WebDir)
	dataPath := resolvePath(root, cfg.DataPath)

	if _, err := os.Stat(filepath.Join(webDir, "index.html")); err != nil {
		log.Fatalf("找不到前端入口 %s。请先在 frontend/ 执行 npm install && npm run build，或用 -web 指定目录", webDir)
	}

	db, err := store.Open(dataPath)
	if err != nil {
		log.Fatalf("打开数据文件失败: %v", err)
	}
	handler := httpapi.New(service.New(db), webDir, cfg.Dev).Handler()

	server := &http.Server{
		Addr:              cfg.Addr,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	go func() {
		log.Printf("奶蛙寻厕服务已启动（Gin）")
		log.Printf("监听地址: %s", cfg.Addr)
		log.Printf("本机访问: http://127.0.0.1%s", portSuffix(cfg.Addr))
		for _, ip := range LANIPs() {
			log.Printf("手机访问: http://%s%s", ip, portSuffix(cfg.Addr))
		}
		log.Printf("前端目录: %s", webDir)
		log.Printf("数据文件: %s", dataPath)
		if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("服务启动失败: %v", err)
		}
	}()

	<-ctx.Done()
	log.Printf("正在关闭，奶蛙收拾纸篓中…")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	_ = server.Shutdown(shutdownCtx)
}

// findRoot walks up from the executable directory and the working directory so
// both `go run ./cmd/server` and a built exe next to the source tree work.
func findRoot() (string, error) {
	starts := []string{}
	if exe, err := os.Executable(); err == nil {
		starts = append(starts, filepath.Dir(exe))
	}
	if wd, err := os.Getwd(); err == nil {
		starts = append(starts, wd)
	}
	for _, start := range starts {
		dir := start
		for depth := 0; depth < 5; depth++ {
			if isProjectRoot(dir) {
				return dir, nil
			}
			parent := filepath.Dir(dir)
			if parent == dir {
				break
			}
			dir = parent
		}
	}
	return "", errors.New("无法定位项目根目录：请在包含 go.mod 与 frontend/ 的目录中运行")
}

func isProjectRoot(dir string) bool {
	if info, err := os.Stat(filepath.Join(dir, "go.mod")); err == nil && !info.IsDir() {
		return true
	}
	for _, name := range []string{"frontend", "web"} {
		if info, err := os.Stat(filepath.Join(dir, name)); err == nil && info.IsDir() {
			return true
		}
	}
	return false
}

func resolveWebDir(root, value string) string {
	if value != "" {
		return resolvePath(root, value)
	}
	for _, rel := range []string{"frontend/dist", "web"} {
		dir := filepath.Join(root, rel)
		if info, err := os.Stat(filepath.Join(dir, "index.html")); err == nil && info.Mode().IsRegular() {
			return dir
		}
	}
	return filepath.Join(root, "frontend", "dist")
}

func resolvePath(root, value string) string {
	if value == "" {
		return root
	}
	if filepath.IsAbs(value) {
		return value
	}
	return filepath.Join(root, value)
}

func portSuffix(addr string) string {
	_, port, err := net.SplitHostPort(addr)
	if err != nil || port == "" {
		return ":8090"
	}
	return ":" + port
}

func LANIPs() []string {
	var out []string
	interfaces, err := net.Interfaces()
	if err != nil {
		return out
	}
	for _, iface := range interfaces {
		if iface.Flags&net.FlagUp == 0 || iface.Flags&net.FlagLoopback != 0 {
			continue
		}
		addrs, err := iface.Addrs()
		if err != nil {
			continue
		}
		for _, address := range addrs {
			var ip net.IP
			switch value := address.(type) {
			case *net.IPNet:
				ip = value.IP
			case *net.IPAddr:
				ip = value.IP
			}
			if ip == nil || ip.IsLoopback() || strings.HasPrefix(ip.String(), "169.254.") {
				continue
			}
			if ip.To4() != nil {
				out = append(out, ip.String())
			}
		}
	}
	return out
}
