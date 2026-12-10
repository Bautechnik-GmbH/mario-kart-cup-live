const statusMessage = document.querySelector('#status');
const invite = location.hash.slice(1);
const target = 'https://raw.githubusercontent.com/Bautechnik-GmbH/mario-kart-cup-live/collegamento/diretta.json';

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

async function openTournament() {
  try {
    const url = new URL(target);
    url.searchParams.set('v', Date.now());
    const response = await fetch(url, {cache: 'no-store', signal: AbortSignal.timeout(6000)});
    if (!response.ok) throw Error('Collegamento non disponibile');
    const {host, fallback} = await response.json();
    const addresses = [...new Set([host, fallback])]
      .filter(address => typeof address === 'string' && /^[a-z0-9-]+\.trycloudflare\.com$/.test(address));
    const available = await Promise.any(addresses.map(reachable));
    location.replace(`https://${available}/t/${invite}/`);
  } catch {
    statusMessage.textContent = 'In attesa della diretta. La pagina riproverà tra poco.';
    setTimeout(openTournament, 5000);
  }
}

if (/^[\w-]{24}$/.test(invite)) openTournament();
else statusMessage.textContent = 'Inquadra il QR del torneo per accedere.';
