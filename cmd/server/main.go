package main

import (
	"context"
	"errors"
	"flag"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"naiwa/internal/api"
	"naiwa/internal/store"
)

func main() {
	addr := flag.String("addr", "127.0.0.1:8090", "HTTP 监听地址")
	webDir := flag.String("web", "web", "前端静态文件目录")
	dataPath := flag.String("data", "data/naiwa.json", "JSON 数据文件")
	flag.Parse()

	// 云平台（Render / Railway / Fly / 任意容器）通过环境变量注入监听端口，
	// 显式传入 -addr 时以命令行参数为准。
	if port := strings.TrimSpace(os.Getenv("PORT")); port != "" && *addr == "127.0.0.1:8090" {
		*addr = "0.0.0.0:" + port
	}
	if dataEnv := strings.TrimSpace(os.Getenv("NAIWA_DATA")); dataEnv != "" && *dataPath == "data/naiwa.json" {
		*dataPath = dataEnv
	}

	root, err := findRoot()
	if err != nil {
		log.Fatal(err)
	}
	if !filepath.IsAbs(*webDir) {
		*webDir = filepath.Join(root, *webDir)
	}
	if !filepath.IsAbs(*dataPath) {
		*dataPath = filepath.Join(root, *dataPath)
	}
	if info, err := os.Stat(*webDir); err != nil || !info.IsDir() {
		log.Fatalf("找不到前端目录: %s（请在项目根目录启动）", *webDir)
	}

	db, err := store.Open(*dataPath)
	if err != nil {
		log.Fatalf("打开数据文件失败: %v", err)
	}
	handler := api.New(db, *webDir).Handler()

	server := &http.Server{
		Addr:              *addr,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	go func() {
		log.Printf("奶蛙寻厕服务已启动")
		log.Printf("监听地址: %s", *addr)
		log.Printf("本机访问: http://127.0.0.1%s", portSuffix(*addr))
		for _, ip := range LANIPs() {
			log.Printf("手机访问: http://%s%s", ip, portSuffix(*addr))
		}
		log.Printf("数据文件: %s", *dataPath)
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

func findRoot() (string, error) {
	if exe, err := os.Executable(); err == nil {
		dir := filepath.Dir(exe)
		if info, statErr := os.Stat(filepath.Join(dir, "web")); statErr == nil && info.IsDir() {
			return dir, nil
		}
	}
	wd, err := os.Getwd()
	if err != nil {
		return "", err
	}
	if info, statErr := os.Stat(filepath.Join(wd, "web")); statErr == nil && info.IsDir() {
		return wd, nil
	}
	return "", errors.New("无法定位项目根目录，请在包含 web/ 的目录中运行")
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
