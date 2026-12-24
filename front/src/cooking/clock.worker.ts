// Le navigateur ralentit les minuteries d'un onglet masqué jusqu'à une par minute, pas celles d'un worker.
setInterval(() => postMessage(null), 250)
