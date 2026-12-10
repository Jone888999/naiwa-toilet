# 部署到公网服务器（电脑关机 / 断网也能访问）
#
# 目标：网址由服务器提供，本机只在开发和演示时使用。
# 本项目是 Gin 后端 + React 静态前端，不能只用静态托管（GitHub Pages / Vercel 静态），
# 需要能跑二进制的容器环境。仓库里已经准备好：
#   Dockerfile      两阶段构建（Node 构建 React → Go 编译单二进制），监听 $PORT
#   render.yaml     Render 一键蓝图（免费档、新加坡区）
#   .dockerignore   构建上下文瘦身
#
# ─── 方式一：Render（免费档）──────────────────────────────────────────
# 1. 新建 GitHub 仓库并上传本项目（见 README）。
# 2. https://render.com → 用 GitHub 登录 → New → Blueprint。
# 3. 选中刚推的仓库，Render 会读取根目录 render.yaml，点 Apply。
# 4. 等 3–5 分钟构建完成，得到固定网址：https://naiwa-toilet.onrender.com
#
# 免费档说明：
#   - 15 分钟没人访问会自动休眠，下次打开要等 30–60 秒冷启动。
#   - 容器磁盘是临时的：重启/重新部署后 data/naiwa.json 会重置为种子数据。
#   - 想保留数据就升级带 Disk 的付费档，把 Disk 挂到 /app/data；
#     或改用下面的自有服务器 + 数据卷。
#
# ─── 方式二：自己的云服务器（阿里云 / 腾讯云 / 校园服务器）─────────────
#   scp -r . user@服务器:/opt/naiwa
#   ssh user@服务器
#   cd /opt/naiwa
#   docker build -t naiwa .
#   docker run -d --restart=always -p 80:8080 -v /opt/naiwa-data:/app/data naiwa
#   网址：http://服务器公网IP/ ，绑域名后更好记。
#
#   数据卷 /opt/naiwa-data 会保存 naiwa.json 与 naiwa.json.bak；重建容器不丢账号。
#
#   （没有 Docker 时）
#   cd frontend && npm install && npm run build && cd ..
#   go build -trimpath -ldflags "-s -w" -o naiwa ./cmd/server
#   NAIWA_DATA=/opt/naiwa-data/naiwa.json PORT=80 ./naiwa
#
# ─── 方式三：本地临时隧道（电脑必须开着）────────────────────────────
#   cloudflared tunnel --url http://127.0.0.1:8090 --protocol http2
#   缺点：电脑关机 / 断网 / 重启后网址失效，且每次网址会变。
#
# 环境变量：
#   PORT        监听端口（云平台自动注入；显式 -addr 时以 -addr 为准）
#   NAIWA_DATA  数据文件路径，默认 data/naiwa.json
#   NAIWA_DEV   1 时允许 Vite 开发代理来源（生产不要开）
#
# 备份：
#   data/naiwa.json 是唯一业务数据文件；每次写入会同步生成 data/naiwa.json.bak。
#   迁移服务器时复制这两个文件到新环境的 /app/data 即可。
