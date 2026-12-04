// Rename this file to data.js and customize your VLANs and default entries.
// Adding or removing an object in VLANS automatically updates the tabs, counters, and grid.

const VLANS = [
  {
    id: "192.168.1",
    label: "VLAN 1 • Primary LAN",
    desc: "192.168.1.0/24 — Core Network, Switches & NAS",
    dhcpStart: 100,
    dhcpEnd: 199
  },
  {
    id: "192.168.10",
    label: "VLAN 10 • Servers & Services",
    desc: "192.168.10.0/24 — Hypervisors, Containers & Self-Hosted Apps",
    dhcpStart: 150,
    dhcpEnd: 240
  },
  {
    id: "192.168.20",
    label: "VLAN 20 • IoT",
    desc: "192.168.20.0/24 — Smart Home & Isolated Devices",
    dhcpStart: 50,
    dhcpEnd: 199
  }
];

const DEFAULT_DATA = [
  // VLAN 1 - Primary LAN
  { ip: "192.168.1.1",   host: "gateway-lan",      type: "Gateway",       notes: "Primary Router / Gateway" },
  { ip: "192.168.1.10",  host: "core-switch",      type: "Host / Infra",  notes: "Main Managed Switch" },
  { ip: "192.168.1.20",  host: "nas-storage",      type: "Host / Infra",  notes: "Network Attached Storage" },

  // VLAN 10 - Servers & Services
  { ip: "192.168.10.1",  host: "gateway-servers",  type: "Gateway",       notes: "VLAN 10 Gateway" },
  { ip: "192.168.10.10", host: "hypervisor-01",    type: "Host / Infra",  notes: "Proxmox / VM Host" },
  { ip: "192.168.10.20", host: "reverse-proxy",    type: "LXC / Service", notes: "Nginx Proxy Manager" },
  { ip: "192.168.10.50", host: "docker-host",      type: "LXC / Service", notes: "Container Stack" },

  // VLAN 20 - IoT
  { ip: "192.168.20.1",  host: "gateway-iot",      type: "Gateway",       notes: "VLAN 20 Gateway" },
  { ip: "192.168.20.10", host: "home-assistant",   type: "LXC / Service", notes: "Home Automation Hub" }
];
