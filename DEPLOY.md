# 部署说明

本项目是 **Gin 后端 + React 静态前端**，一个进程同时提供 `/api` 和页面，不能只做静态托管。
推荐用 Docker 部署，并把 `/app/data` 挂成持久卷。

---

## 1. 构建镜像

```bash
docker build -t naiwa:local .
```

两阶段构建：

1. Node 构建 `frontend/dist`；
2. Go 编译单二进制；
3. 运行镜像只包含二进制、`frontend/dist` 和 `/app/data`。

镜像启动时显式使用：

```text
-web  /app/frontend/dist
-data /app/data/naiwa.json
```

因此容器里不需要源码树或 `go.mod`。

---

## 2. 运行（HTTP）

```bash
docker volume create naiwa-data
docker run -d --name naiwa --restart unless-stopped \
  -p 127.0.0.1:8080:8080 \
  -v naiwa-data:/app/data \
  naiwa:local
```

- 只把 8080 绑在 `127.0.0.1`，由反向代理对外提供 80/443；
- 数据卷 `naiwa-data` 保存 `naiwa.json` 与 `naiwa.json.bak`；
- 容器以 uid `10001`（用户 `naiwa`）运行。

### 导入现有数据时的权限

如果手工把 `naiwa.json` 放进数据卷，**必须把卷目录交给 10001**，否则容器无法写入，
表现是登录、打卡等写操作静默失败或返回 500：

```bash
docker run --rm -u 0 -v naiwa-data:/data -v "$PWD/data:/seed:ro" \
  --entrypoint sh naiwa:local \
  -c 'cp /seed/naiwa.json /data/ && chown -R 10001:10001 /data'
```

检查：

```bash
docker run --rm -v naiwa-data:/data --entrypoint sh naiwa:local -c 'ls -ln /data'
# 期望 naiwa.json 与 .bak 的 uid/gid 都是 10001
```

---

## 3. HTTPS（Caddy 自动证书）

应用退到 `127.0.0.1:8080`，Caddy 负责 80/443、证书和 HSTS。

### 3.1 没有域名时：用 sslip.io

`8.148.66.15.sslip.io` 会解析到 `8.148.66.15`，可以直接申请 Let's Encrypt 证书，
适合演示；正式项目建议换成自己的域名。

`/root/caddy/Caddyfile`：

```caddyfile
8.148.66.15.sslip.io {
    encode gzip
    header Strict-Transport-Security "max-age=31536000"
    reverse_proxy 127.0.0.1:8080 {
        header_up Host {host}
        header_up X-Forwarded-Proto {scheme}
    }
}

# 旧 IP 地址跳转到 HTTPS 域名
http://8.148.66.15 {
    redir https://8.148.66.15.sslip.io{uri} permanent
}
```

启动：

```bash
mkdir -p /root/caddy/data /root/caddy/config
docker run -d --name caddy --restart unless-stopped --network host \
  -v /root/caddy/Caddyfile:/etc/caddy/Caddyfile:ro \
  -v /root/caddy/data:/data \
  -v /root/caddy/config:/config \
  caddy:2-alpine
```

验证：

```bash
docker logs --tail 30 caddy                     # 看到 certificate obtained successfully
curl -s https://8.148.66.15.sslip.io/api/health
curl -sI http://8.148.66.15/                    # 301 → HTTPS 域名
```

### 3.2 自有域名

1. 把域名 A 记录指向服务器公网 IP；
2. 把 Caddyfile 中的 `8.148.66.15.sslip.io` 换成域名；
3. `docker exec caddy caddy reload --config /etc/caddy/Caddyfile`。

应用通过 `X-Forwarded-Proto` 识别 HTTPS，并自动给 Session Cookie 加 `Secure`。

> HTTPS 证书需要 80/443 对 Let's Encrypt 可达；Caddy 默认用 `tls-alpn-01`，只开 443 也可完成挑战。

---

## 4. 安全加固

### 4.1 对外端口

只开放：

```text
22   SSH
80   HTTP（跳转 HTTPS / ACME）
443  HTTPS
```

应用端口 8080 和代理控制端口 9090 只监听 `127.0.0.1`。

阿里云安全组只放行 22/80/443；主机侧再加一层 UFW：

```bash
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
ufw status verbose
```

### 4.2 非 root 运维账号

```bash
useradd -m -s /bin/bash -G sudo,docker deploy
mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys
echo 'deploy ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/90-deploy
chmod 440 /etc/sudoers.d/90-deploy
```

注意：**不要用 `passwd -l deploy`**，锁定密码会让 SSH 公钥登录也被拒。
需要无密码公钥登录时，给账号设置一个随机密码（不记录）或使用 `usermod -p '*'`。

SSH 加固 `/etc/ssh/sshd_config.d/99-hardening.conf`：

```text
PermitRootLogin prohibit-password
PasswordAuthentication no
KbdInteractiveAuthentication no
```

```bash
sshd -t && systemctl reload ssh
sshd -T | grep -E 'permitrootlogin|passwordauthentication'
```

### 4.3 代理 / 面板只监听本机

如果服务器上跑着 mihomo/clash 之类的代理，把控制端口从 `0.0.0.0:9090` 改成
`127.0.0.1:9090`：

```yaml
external-controller: "127.0.0.1:9090"
```

同时改 runtime 配置与模板配置，`systemctl restart mihomo`，用 `ss -tlnp | grep 9090` 确认。

---

## 5. 数据备份

数据卷路径：

```text
/var/lib/docker/volumes/naiwa-data/_data/naiwa.json
/var/lib/docker/volumes/naiwa-data/_data/naiwa.json.bak
```

备份：

```bash
docker run --rm -v naiwa-data:/data -v /root:/backup \
  --entrypoint sh caddy:2-alpine \
  -c 'tar czf /backup/naiwa-data.tgz -C /data .'
```

恢复：把归档解回卷目录，并重新 `chown -R 10001:10001`。

---

## 6. 环境变量

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `PORT` | 8080（镜像） | 监听端口；显式 `-addr` 优先 |
| `NAIWA_DATA` | `/app/data/naiwa.json`（镜像） | 数据文件 |
| `NAIWA_DEV` | 空 | 开发态放行 Vite 代理来源，生产不要开 |
| `NAIWA_ALLOWED_ORIGINS` | 空 | 额外允许的 Origin，逗号分隔 |

---

## 7. Render（可选）

`render.yaml` 提供 Docker 运行时蓝图，健康检查为 `/api/health`。
免费实例会休眠且没有持久盘；要保数据需挂 Disk 到 `/app/data`，或改用自建服务器 + 数据卷。
