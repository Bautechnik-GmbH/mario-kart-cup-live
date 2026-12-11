const statusMessage = document.querySelector('#status');
const invite = location.hash.slice(1);
const target = 'https://raw.githubusercontent.com/Bautechnik-GmbH/mario-kart-cup-live/collegamento/diretta.json';
const latestTarget = 'https://api.github.com/repos/Bautechnik-GmbH/mario-kart-cup-live/contents/diretta.json?ref=collegamento';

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

async function findLiveHost(source, encoded = false) {
  const url = new URL(source);
  url.searchParams.set('v', Date.now());
  const response = await fetch(url, {cache: 'no-store', signal: AbortSignal.timeout(6000)});
  if (!response.ok) throw Error('Collegamento non disponibile');
  const data = await response.json();
  const {host, fallback} = encoded ? JSON.parse(atob(data.content)) : data;
  const addresses = [...new Set([host, fallback])]
    .filter(address => typeof address === 'string' && /^[a-z0-9-]+\.trycloudflare\.com$/.test(address));
  return Promise.any(addresses.map(reachable));
}

async function openTournament() {
  try {
    const available = await findLiveHost(target).catch(() => findLiveHost(latestTarget, true));
    const viewer = new URL(`https://${available}/t/${invite}/`);
    if (new URLSearchParams(location.search).get('vista') === 'monitor') viewer.searchParams.set('vista', 'monitor');
    else if (matchMedia('(pointer: coarse), (max-width: 740px)').matches) viewer.searchParams.set('vista', 'personale');
    location.replace(viewer.href);
  } catch {
    statusMessage.textContent = 'In attesa della diretta. La pagina riproverà tra poco.';
    setTimeout(openTournament, 5000);
  }
}

if (/^[\w-]{24}$/.test(invite)) openTournament();
else statusMessage.textContent = 'Inquadra il QR del torneo per accedere.';
