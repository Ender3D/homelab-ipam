let currentSubnet = "192.168.80";
let entries = JSON.parse(localStorage.getItem("homelab_ipam_v4")) || DEFAULT_DATA;

async function initData() {
  try {
    const res = await fetch("/api/data");
    const serverData = await res.json();
    if (Array.isArray(serverData) && serverData.length > 0) {
      entries = serverData;
      localStorage.setItem("homelab_ipam_v4", JSON.stringify(entries));
    } else {
      await syncToServer();
    }
  } catch (err) {
    console.warn("Server sync unavailable, using local cache:", err);
  }
  renderAll();
}

async function syncToServer() {
  try {
    const res = await fetch("/api/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entries)
    });
    if (res.ok) {
      flashStatus("✓ Saved to TrueNAS SMB");
    } else {
      flashStatus("⚠ Saved locally (SMB write failed)");
    }
  } catch (err) {
    flashStatus("⚠ Saved locally (Server offline)");
  }
}

function save() {
  entries.sort((a, b) => a.ip.localeCompare(b.ip, undefined, { numeric: true }));
  localStorage.setItem("homelab_ipam_v4", JSON.stringify(entries));
  renderAll();
  syncToServer();
}

function flashStatus(msg) {
  const status = document.getElementById("saveStatus");
  status.textContent = msg;
  setTimeout(() => { status.textContent = "✓ Saved to browser"; }, 2200);
}

function selectVlan(subnet) {
  currentSubnet = subnet;
  document.getElementById("newIp").placeholder = `IP (e.g. ${subnet}.50)`;
  renderAll();
}

function renderTabs() {
  const container = document.getElementById("vlanTabs");
  container.innerHTML = "";
  VLANS.forEach(v => {
    const count = entries.filter(e => e.ip.startsWith(v.id + ".")).length;
    const btn = document.createElement("button");
    btn.className = `vlan-tab ${v.id === currentSubnet ? "active" : ""}`;
    btn.textContent = `${v.label} (${count})`;
    btn.onclick = () => selectVlan(v.id);
    container.appendChild(btn);
  });
}

function renderGrid() {
  const grid = document.getElementById("subnetGrid");
  grid.innerHTML = "";
  const vlanEntries = entries.filter(e => e.ip.startsWith(currentSubnet + "."));
  const ipMap = {};
  vlanEntries.forEach(e => {
    const octet = parseInt(e.ip.split(".")[3], 10);
    ipMap[octet] = e;
  });

  const usedCount = Object.keys(ipMap).length;
  const freeCount = 254 - usedCount;
  const vlanMeta = VLANS.find(v => v.id === currentSubnet);
  document.getElementById("subnetSummary").textContent = `${vlanMeta.desc}  |  Used: ${usedCount} / 254  •  Free: ${freeCount}`;

  for (let i = 1; i <= 254; i++) {
    const cell = document.createElement("div");
    const entry = ipMap[i];
    cell.textContent = `.${i}`;
    if (entry) {
      let cls = "static";
      if (entry.type === "Gateway") cls = "gateway";
      else if (entry.type === "LXC / Service") cls = "lxc";
      else if (entry.type === "Reserved") cls = "reserved";
      cell.className = `ip-cell ${cls}`;
      cell.title = `${entry.ip} — ${entry.host} (${entry.notes})`;
      cell.onclick = () => highlightRow(entry.ip);
    } else {
      const inDhcp = vlanMeta.dhcpStart && i >= vlanMeta.dhcpStart && i <= vlanMeta.dhcpEnd;
      cell.className = inDhcp ? "ip-cell dhcp-pool" : "ip-cell";
      cell.title = inDhcp
        ? `${currentSubnet}.${i} — DHCP Pool (Click to assign static/reservation)`
        : `${currentSubnet}.${i} — Free (Click to assign)`;
      cell.onclick = () => {
        document.getElementById("newIp").value = `${currentSubnet}.${i}`;
        document.getElementById("newHost").focus();
      };
    }
    grid.appendChild(cell);
  }
}

function highlightRow(ip) {
  document.getElementById("searchBox").value = "";
  renderTable();
  const row = document.getElementById(`row-${ip.replace(/\./g, "-")}`);
  if (row) {
    row.scrollIntoView({ behavior: "smooth", block: "center" });
    row.classList.add("highlight-row");
    setTimeout(() => row.classList.remove("highlight-row"), 1600);
  }
}

function renderTable() {
  const q = document.getElementById("searchBox").value.toLowerCase();
  const tbody = document.getElementById("ipTableBody");
  tbody.innerHTML = "";

  entries.forEach((item, idx) => {
    if (!item.ip.startsWith(currentSubnet + ".")) return;
    const match = [item.ip, item.host, item.type, item.notes].some(v => v.toLowerCase().includes(q));
    if (!match) return;

    let tagClass = "tag-static";
    if (item.type === "Gateway") tagClass = "tag-gateway";
    else if (item.type === "LXC / Service") tagClass = "tag-lxc";
    else if (item.type === "Reserved") tagClass = "tag-reserved";

    const tr = document.createElement("tr");
    tr.id = `row-${item.ip.replace(/\./g, "-")}`;
    tr.innerHTML = `
      <td class="mono" contenteditable="true" onblur="editCell(${idx}, 'ip', this)">${item.ip}</td>
      <td class="mono" contenteditable="true" onblur="editCell(${idx}, 'host', this)">${item.host}</td>
      <td><span class="tag ${tagClass}">${item.type}</span></td>
      <td contenteditable="true" onblur="editCell(${idx}, 'notes', this)">${item.notes}</td>
      <td class="cmd-bar">
        <button onclick="copyText('ssh root@${item.ip}')">SSH</button>
        <button onclick="copyText('ping -c 4 ${item.ip}')">Ping</button>
        <button onclick="window.open('http://${item.ip}', '_blank')">HTTP</button>
        <button class="danger" onclick="deleteEntry(${idx})">✕</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function renderAll() {
  renderTabs();
  renderGrid();
  renderTable();
}

function addEntry() {
  const ip = document.getElementById("newIp").value.trim();
  const host = document.getElementById("newHost").value.trim();
  const type = document.getElementById("newType").value;
  const notes = document.getElementById("newNotes").value.trim();
  if (!ip || !host) return alert("IP Address and Hostname are required.");
  
  const parts = ip.split(".");
  if (parts.length === 4) {
    const prefix = `${parts[0]}.${parts[1]}.${parts[2]}`;
    if (VLANS.some(v => v.id === prefix)) currentSubnet = prefix;
  }

  entries.push({ ip, host, type, notes });
  ["newIp", "newHost", "newNotes"].forEach(id => document.getElementById(id).value = "");
  save();
}

function deleteEntry(idx) {
  if (confirm(`Remove ${entries[idx].ip} (${entries[idx].host})?`)) {
    entries.splice(idx, 1);
    save();
  }
}

function editCell(idx, field, el) {
  entries[idx][field] = el.innerText.trim();
  save();
}

function copyText(txt) {
  navigator.clipboard.writeText(txt);
  flashStatus(`Copied: ${txt}`);
}

function copyScanCmd() {
  copyText(`nmap -sn ${currentSubnet}.0/24`);
}

function exportJson() {
  const blob = new Blob([JSON.stringify(entries, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "ndrsbox-ipam-backup.json";
  a.click();
}

function importJson() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json";
  input.onchange = e => {
    const reader = new FileReader();
    reader.onload = ev => {
      entries = JSON.parse(ev.target.result);
      save();
    };
    reader.readAsText(e.target.files[0]);
  };
  input.click();
}

function resetDefaults() {
  if (confirm("Reset table back to your default IP list?")) {
    entries = JSON.parse(JSON.stringify(DEFAULT_DATA));
    save();
  }
}

initData();