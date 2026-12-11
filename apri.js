const statusMessage = document.querySelector('#status');
const access = document.querySelector('#access');
const wifiLinks = document.querySelector('#via-wifi');
const invite = location.hash.slice(1);
const target = 'https://raw.githubusercontent.com/Bautechnik-GmbH/mario-kart-cup-live/collegamento/diretta.json';
const latestTarget = 'https://api.github.com/repos/Bautechnik-GmbH/mario-kart-cup-live/contents/diretta.json?ref=collegamento';
const monitor = new URLSearchParams(location.search).get('vista') === 'monitor';
const mobile = !monitor && matchMedia('(pointer: coarse), (max-width: 740px)').matches;

function reachable(host) {
  return new Promise((resolve, reject) => {
    const probe = new Image();
    const timeout = setTimeout(() => reject(Error('Tempo di connessione scaduto')), 3800);
    probe.onload = () => {
      clearTimeout(timeout);
      resolve(host);
    };
    probe.onerror = () => {
      clearTimeout(timeout);
      reject(Error('Diretta non raggiungibile'));
    };
    probe.src = `https://${host}/assets/bautechnik.png?v=${Date.now()}`;
  });
}

async function loadDirectory(source, encoded = false) {
  const url = new URL(source);
  url.searchParams.set('v', Date.now());
  const response = await fetch(url, {cache: 'no-store', signal: AbortSignal.timeout(6000)});
  if (!response.ok) throw Error('Collegamento non disponibile');
  const data = await response.json();
  return encoded ? JSON.parse(atob(data.content)) : data;
}

function findLiveHost({host, fallback}) {
  const addresses = [...new Set([host, fallback])]
    .filter(address => typeof address === 'string' && /^[a-z0-9-]+\.trycloudflare\.com$/.test(address));
  return Promise.any(addresses.map(reachable));
}

async function showWifi(lan) {
  if (!lan) return;
  try {
    const bytes=raw=>Uint8Array.from(atob(raw),char=>char.charCodeAt(0));
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(invite));
    const key=await crypto.subtle.importKey('raw',digest,'AES-GCM',false,['decrypt']);
    const decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(lan.iv)},key,bytes(lan.data));
    const addresses=JSON.parse(new TextDecoder().decode(decoded));
    const links=addresses.filter(address=>{
      if (typeof address!=='string'||!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(address)) return false;
      const octets=address.split('.').map(Number);
      const [first,second]=octets;
      return octets.every(value=>value<=255)&&(first===10||first===172&&second>=16&&second<=31||first===192&&second===168);
    }).map(address=>{
      const link=document.createElement('a');
      link.href=`http://${address}:8787/t/${invite}/?vista=personale`;
      link.textContent='Wi-Fi · '+address.split('.').slice(0,3).join('.')+'.x';
      return link;
    });
    if (links.length) {
      wifiLinks.replaceChildren(...links);
      access.hidden=false;
    }
  } catch { /* Local access details are optional. */ }
}

async function openTournament() {
  let lan;
  async function findTarget(source, encoded) {
    const directory = await loadDirectory(source, encoded);
    lan = directory.lan ?? lan;
    return findLiveHost(directory);
  }

  try {
    const available = await findTarget(target,false).catch(() => findTarget(latestTarget,true));
    const viewer = new URL(`https://${available}/t/${invite}/`);
    if (monitor) viewer.searchParams.set('vista','monitor');
    if (mobile) viewer.searchParams.set('vista','personale');
    location.replace(viewer.href);
  } catch {
    if (mobile) await showWifi(lan);
    statusMessage.textContent = wifiLinks.childElementCount
      ? 'La diretta pubblica non è raggiungibile. Se sei in sede, puoi aprire Il mio torneo tramite il Wi-Fi locale.'
      : 'In attesa della diretta. La pagina riproverà tra poco.';
    setTimeout(openTournament, 5000);
  }
}

if (/^[\w-]{24}$/.test(invite)) openTournament();
else statusMessage.textContent = 'Inquadra il QR del torneo per accedere.';
