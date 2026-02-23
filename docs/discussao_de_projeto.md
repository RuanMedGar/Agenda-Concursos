# Discussão de Projeto

Este arquivo é destinado para que:
1. As **Inteligências Artificiais (IAs)** documentem suas incertezas ou impeditivos pontuais de negócio.
2. Os **Mantenedores / Engenheiros de Software Humanos** analisem os tópicos listados e apliquem esclarecimentos que possibilitem decisões a serem tomadas com segurança.

**Instrução à IA**: Sempre que você, como agente inteligente, esbarrar em uma dúvida de regra de negócio, ou mesmo no caso de documentações inconclusivas em que continuar seria perigoso para o fluxo, pare o que estiver fazendo e documente detalhadamente o questionamento aqui na seção "Em Aberto". Notifique os humanos através do chat. Finalize sua proposição a assinando com sua respectiva data de criação. Caso o humano edite esse arquivo, você deve discutir e descrever nessa página o que ele propor, mas nunca implementar diretamente.

---

Bora discutir aqui:
Falei com duas IAs e elas me disseram isso:
IA 1{}
**Sim, é perfeitamente possível** (e, na verdade, é a melhor maneira de aprender como a tecnologia funciona "debaixo do capô").

Você não precisa de Angular, React, Vue ou qualquer ferramenta de build. Um PWA nada mais é do que um site comum turbinado com alguns arquivos extras que informam ao navegador como ele deve se comportar quando instalado.

Aqui está o "kit básico" que você precisa implementar com HTML, CSS e JS puro:

### Os 3 Requisitos Obrigatórios

Para que o navegador habilite o botão de "Instalar" e o site funcione offline, você precisa de apenas três coisas:

1.  **HTTPS**: O site deve estar seguro (ou rodando em `localhost` para testes).
2.  **Web App Manifest**: Um arquivo JSON simples que diz o nome do app, ícones e cores.
3.  **Service Worker**: Um arquivo JavaScript separado que gerencia o cache e o funcionamento offline.

---

### Exemplo Prático (Copiar e Colar)

Aqui está um esqueleto funcional de um PWA sem frameworks:

#### 1. Crie o arquivo `manifest.json`
Este arquivo define como o app aparece na tela do celular.
```json
{
  "name": "Meu PWA Puro",
  "short_name": "PWA Puro",
  "start_url": "./",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#000000",
  "icons": [
    {
      "src": "icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```
*(Nota: Você precisará de duas imagens png quadradas na pasta raiz com esses nomes para o ícone aparecer).*

#### 2. Configure o `index.html`
Você precisa linkar o manifesto e registrar o Service Worker.

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#000000">
    <title>Meu PWA</title>
    
    <!-- Link para o Manifesto -->
    <link rel="manifest" href="./manifest.json">
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <h1>Olá, PWA!</h1>
    <p>Este site funciona offline.</p>

    <script>
        // Registrar o Service Worker
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('Service Worker registrado!', reg))
            .catch(err => console.log('Erro ao registrar:', err));
        }
    </script>
</body>
</html>
```

#### 3. Crie o arquivo `sw.js` (O Service Worker)
Este é o cérebro do PWA. Ele intercepta as requisições de rede. Para ser considerado instalável, ele **precisa** ter um evento `fetch` (mesmo que básico).

```javascript
const CACHE_NAME = 'meu-pwa-v1';
const urlsToCache = [
  './',
  './index.html',
  './style.css',
  './manifest.json'
];

// 1. Instalação: armazena os arquivos no cache
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

// 2. Interceptação: serve arquivos do cache quando offline
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Retorna do cache se encontrar, senão busca na rede
        return response || fetch(event.request);
      })
  );
});
```

### Resumo
Se você colocar esses 3 arquivos em uma pasta, adicionar dois ícones (192px e 512px) e abrir isso através de um servidor local (como o Live Server do VS Code ou XAMPP), o navegador já vai identificar como um aplicativo instalável.
}

IA 2:{
    **Sim, é perfeitamente possível** (e, na verdade, é a melhor maneira de aprender como a tecnologia funciona "debaixo do capô").

Você não precisa de Angular, React, Vue ou qualquer ferramenta de build. Um PWA nada mais é do que um site comum turbinado com alguns arquivos extras que informam ao navegador como ele deve se comportar quando instalado.

Aqui está o "kit básico" que você precisa implementar com HTML, CSS e JS puro:

### Os 3 Requisitos Obrigatórios

Para que o navegador habilite o botão de "Instalar" e o site funcione offline, você precisa de apenas três coisas:

1.  **HTTPS**: O site deve estar seguro (ou rodando em `localhost` para testes).
2.  **Web App Manifest**: Um arquivo JSON simples que diz o nome do app, ícones e cores.
3.  **Service Worker**: Um arquivo JavaScript separado que gerencia o cache e o funcionamento offline.

---

### Exemplo Prático (Copiar e Colar)

Aqui está um esqueleto funcional de um PWA sem frameworks:

#### 1. Crie o arquivo `manifest.json`
Este arquivo define como o app aparece na tela do celular.
```json
{
  "name": "Meu PWA Puro",
  "short_name": "PWA Puro",
  "start_url": "./",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#000000",
  "icons": [
    {
      "src": "icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```
*(Nota: Você precisará de duas imagens png quadradas na pasta raiz com esses nomes para o ícone aparecer).*

#### 2. Configure o `index.html`
Você precisa linkar o manifesto e registrar o Service Worker.

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#000000">
    <title>Meu PWA</title>
    
    <!-- Link para o Manifesto -->
    <link rel="manifest" href="./manifest.json">
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <h1>Olá, PWA!</h1>
    <p>Este site funciona offline.</p>

    <script>
        // Registrar o Service Worker
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('Service Worker registrado!', reg))
            .catch(err => console.log('Erro ao registrar:', err));
        }
    </script>
</body>
</html>
```

#### 3. Crie o arquivo `sw.js` (O Service Worker)
Este é o cérebro do PWA. Ele intercepta as requisições de rede. Para ser considerado instalável, ele **precisa** ter um evento `fetch` (mesmo que básico).

```javascript
const CACHE_NAME = 'meu-pwa-v1';
const urlsToCache = [
  './',
  './index.html',
  './style.css',
  './manifest.json'
];

// 1. Instalação: armazena os arquivos no cache
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

// 2. Interceptação: serve arquivos do cache quando offline
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Retorna do cache se encontrar, senão busca na rede
        return response || fetch(event.request);
      })
  );
});
```

### Resumo
Se você colocar esses 3 arquivos em uma pasta, adicionar dois ícones (192px e 512px) e abrir isso através de um servidor local (como o Live Server do VS Code ou XAMPP), o navegador já vai identificar como um aplicativo instalável.
}

Quero que a gente transforme nosso projeto em um PWA puro.

---
    
---

## Tópicos Fechados / Resolvidos:

> *(Aba destinada à documentação de debates que já obtiveram o consenso de negócio necessário proveniente de humanos).*
