const statusMessage = document.querySelector('#status');
const invite = location.hash.slice(1);
const target = 'https://raw.githubusercontent.com/Bautechnik-GmbH/mario-kart-cup-live/collegamento/diretta.json';

async function openTournament() {
  try {
    const url = new URL(target);
    url.searchParams.set('v', Date.now());
    const response = await fetch(url, {cache: 'no-store', signal: AbortSignal.timeout(6000)});
    if (!response.ok) throw Error('Collegamento non disponibile');
    const {host} = await response.json();
    if (typeof host !== 'string' || !/^[a-z0-9-]+\.trycloudflare\.com$/.test(host)) {
      throw Error('Collegamento non valido');
    }
    location.replace(`https://${host}/t/${invite}/`);
  } catch {
    statusMessage.textContent = 'In attesa della diretta. La pagina riproverà tra poco.';
    setTimeout(openTournament, 5000);
  }
}

if (/^[\w-]{24}$/.test(invite)) openTournament();
else statusMessage.textContent = 'Inquadra il QR del torneo per accedere.';
