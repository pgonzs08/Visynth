// El navegador frena los temporizadores de la página en segundo plano, pero no los de un Worker
setInterval(() => postMessage(null), 25);
