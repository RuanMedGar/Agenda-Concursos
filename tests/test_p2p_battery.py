import asyncio
from playwright.async_api import async_playwright
import subprocess
import time

# UA Mobiles comuns
IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1"
ANDROID_UA = "Mozilla/5.0 (Linux; Android 10; SM-A205U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/80.0.3987.119 Mobile Safari/537.36"
DESKTOP_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"

async def run_scenario(name, description, agents_configs):
    print(f"\n🚀 [CENÁRIO: {name}]")
    print(f"📖 {description}")
    
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        contexts = []
        pages = []
        
        # Setup de logs
        for idx, config in enumerate(agents_configs):
            ctx = await browser.new_context(user_agent=config['ua'])
            pg = await ctx.new_page()
            
            def make_log_handler(agent_name):
                return lambda msg: print(f"  [{agent_name}] {msg.text}") if any(k in msg.text for k in ['P2P', 'Cloud', 'Isolamento', 'NetworkService', 'Ignifugus', 'Fase', 'Survivor', 'Sleeping', 'Nuvem']) else None

            pg.on("console", make_log_handler(config['name']))
            contexts.append(ctx)
            pages.append(pg)

        # 1. Carregamento
        url = "http://localhost:8080"
        for pg in pages:
            await pg.goto(url)
        
        # 2. Execução Customizada por Cenário
        if name == "DESMAME_SUPERNODE":
            # Aguardamos o handshake e vemos se os mobiles (Light Nodes) matam torrent/nostr ao verem Supernode
            await asyncio.sleep(8)
        
        elif name == "ISOLAMENTO_CLOUD":
            # Deixamos o Supernode sozinho por 15s (timeout rebaixado pra 10s)
            await asyncio.sleep(15)
            
        elif name == "REDE_FRAGIL_ANCHOR":
            # Abre os dois, espera conexao, depois fecha o Light Node
            await asyncio.sleep(6)
            print("  --- Fechando Light Node para deixar Supernode sozinho ---")
            await pages[1].close() # O segundo é o mobile
            await asyncio.sleep(6) # Espera gatilho de rede frágil no Desktop
            
        elif name == "MANY_PEERS_LOAD":
            # Verificamos a malha com 5 agentes
            await asyncio.sleep(12)

        elif name == "BACKGROUND_SYNC":
            # Primeiro entramos
            await asyncio.sleep(5)
            # Simulamos background no mobile
            print("  --- Simulando Mobile Hidden (Minimize) ---")
            await pages[1].evaluate("Object.defineProperty(document, 'visibilityState', {value: 'hidden'}); document.dispatchEvent(new Event('visibilitychange'));")
            await asyncio.sleep(5)

        await browser.close()

async def main():
    print("🌍 Iniciando Servidor de Teste...")
    http_server = subprocess.Popen(["python3", "-m", "http.server", "8080"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    await asyncio.sleep(2)

    try:
        # Cenário 1: Desmame Dinâmico (Fase 3)
        await run_scenario("DESMAME_SUPERNODE", "Verificar se Mobiles desligam trackers ao encontrar Desktop.", [
            {"name": "Desktop(SN)", "ua": DESKTOP_UA},
            {"name": "iPhone(LN)", "ua": IPHONE_UA}
        ])

        # Cenário 2: Isolamento e Cloud (Fase 4 - Pull/Push)
        # Vamos usar o iPhone sozinho.
        await run_scenario("ISOLAMENTO_CLOUD", "Verificar se par sozinho puxa dados da nuvem e carimba de volta.", [
            {"name": "iPhone(Isolated)", "ua": IPHONE_UA}
        ])

        # Cenário 3: Gatilho Oportunista (Fase 4 - Network Drop)
        await run_scenario("REDE_FRAGIL_ANCHOR", "Verificar se Supernode salva snapshot quando par remanescente sai.", [
            {"name": "Desktop(Anchor)", "ua": DESKTOP_UA},
            {"name": "Android(Peer)", "ua": ANDROID_UA}
        ])

        # Cenário 4: Muitas conexões simultâneas
        await run_scenario("MANY_PEERS_LOAD", "Simular malha densa (1 SN + 4 LN).", [
            {"name": "SN", "ua": DESKTOP_UA},
            {"name": "LN1", "ua": IPHONE_UA},
            {"name": "LN2", "ua": ANDROID_UA},
            {"name": "LN3", "ua": IPHONE_UA},
            {"name": "LN4", "ua": ANDROID_UA}
        ])

        # Cenário 5: Background/Derrubada Graciosa (Fase 5)
        await run_scenario("BACKGROUND_SYNC", "Verificar motor de Sleeping no mobile.", [
            {"name": "Desktop", "ua": DESKTOP_UA},
            {"name": "Mobile", "ua": ANDROID_UA}
        ])

    finally:
        http_server.terminate()
        print("\n✅ Bateria de testes concluída.")

if __name__ == "__main__":
    asyncio.run(main())
