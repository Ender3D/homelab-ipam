# Homelab Network & IPAM Console

A lightweight, zero-dependency, self-hosted IP Address Management (IPAM) dashboard built with vanilla HTML/CSS/JS and a standard-library Python backend. Designed for homelabs running multiple VLANs, Proxmox LXCs/VMs, and NAS storage.

![Homelab Network & IPAM Console](homelab-ipam-screen.jpg)

## Features

- **Visual `/24` Subnet Map:** Interactive 254-host grid per VLAN color-coded by role (`Gateway`, `Host / Infra`, `LXC / Service`, `Reserved`, and `Free`).
- **DHCP Pool Guardrails:** Diagonal red-hatched shading highlights your active DHCP ranges so you don't accidentally assign static IPs inside dynamic pools.
- **Click-to-Assign & Inline Editing:** Click any free IP cell to prefill the add form, or click directly on any IP, hostname, or note in the table to edit inline.
- **Quick CLI Actions:** One-click copy for `ssh root@<ip>`, `ping -c 4 <ip>`, `nmap -sn <subnet>.0/24`, and direct HTTP launch.
- **Dual Persistence:** Saves instantly to browser `localStorage` and automatically syncs a clean JSON file to disk (or a mounted SMB/NFS NAS share) via Python.
- **Zero External Dependencies:** No Node.js, no database, and no `pip` packages required—runs on Python 3's built-in `http.server`.

---

## Project Structure

```text
├── index.html            # Main UI layout
├── style.css             # Dark theme & DHCP diagonal hatch styling
├── app.js                # Grid rendering, filtering, inline editing & API sync
├── data.example.js       # Template VLAN & default IP definitions (copy to data.js)
├── server.py             # Lightweight Python HTTP + JSON persistence server
├── ipam.service.example  # Sample systemd unit file with environment overrides
├── nginx.conf.example    # Sample Nginx reverse-proxy configuration
└── README.md
```

---

## Quick Start

### 1. Clone & Configure Your Subnets
```bash
git clone <your-repo-url> /var/www/ipam
cd /var/www/ipam
cp data.example.js data.js
```

Edit `data.js` to match your network:
- **`VLANS`**: Add or remove objects to define your tabs. Each entry requires `id` (first three octets, e.g., `"192.168.10"`), `label`, `desc`, and optional `dhcpStart` / `dhcpEnd` octets.
- **`DEFAULT_DATA`**: Initial seed entries used if no saved JSON file exists yet.

### 2. Run as a `systemd` Service
Copy the example service file and customize your backup path or port via environment variables (no need to edit `server.py`):

```bash
sudo cp ipam.service.example /etc/systemd/system/ipam.service
```

Inside `/etc/systemd/system/ipam.service`, set your preferred save location and port:
```ini
[Unit]
Description=Homelab Network & IPAM Console
After=network-online.target remote-fs.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=/var/www/ipam
Environment="IPAM_BACKUP_FILE=/mnt/Backup/server_apps/ipam-data.json"
Environment="IPAM_PORT=5010"
ExecStart=/usr/bin/python3 -u /var/www/ipam/server.py
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

| Environment Variable | Default | Description |
| :--- | :--- | :--- |
| `IPAM_BACKUP_FILE` | `./ipam-data.json` | Full path where JSON data is saved (local disk or mounted SMB/NFS share). |
| `IPAM_PORT` | `5010` | Local port `server.py` listens on. |

Enable and start the service:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now ipam.service
sudo systemctl status ipam.service
```

> **Note:** Ensure the user running `ipam.service` has write permissions to the `IPAM_BACKUP_FILE` directory.

---

## Reverse Proxy Setup (Nginx)

If you serve the static files with Nginx (or sit behind Nginx Proxy Manager), copy `nginx.conf.example` to proxy `/api/data` to `server.py`:

```bash
sudo cp nginx.conf.example /etc/nginx/sites-available/ipam.conf
sudo ln -s /etc/nginx/sites-available/ipam.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

---

## Backup & Portability

- **Automatic Backups:** Every add, edit, or delete writes formatted JSON directly to `IPAM_BACKUP_FILE`.
- **Manual Export / Import:** Use the **Export JSON** and **Import JSON** buttons in the UI anytime to download or restore a snapshot.
