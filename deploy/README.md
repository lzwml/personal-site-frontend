# 部署文件

`site.sh` 是静态页面的发布入口，在服务器执行 `bash deploy/site.sh --check` 可检查站点文件和 Nginx 配置；执行 `bash deploy/site.sh` 创建时间戳版本并切换 `/var/www/personal`。公开战绩 JSON 不在静态发布包中，由同步插件单独更新。

`nginx-personal-https.conf` 和 `honor-sync.service` 是 2026-12-03 从运行中的服务器保存的**非密钥配置参考**。服务器同时承载其他站点，不能直接用仓库文件覆盖 Nginx 配置；修改时对照实际配置并运行 `nginx -t`。Basic Auth 密码文件和 TLS 私钥不在仓库中。

完整操作见 [运维说明](../docs/05-development/operations.md)。

发布后的最小验证：

```sh
curl -fsSI https://121.43.229.40/personal/
curl -fsSI https://121.43.229.40/personal/honor.html
systemctl is-active honor-sync.service
```
