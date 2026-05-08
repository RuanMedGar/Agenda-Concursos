/**
 * AjudaPage.js
 * Página da Central de Ajuda do Agenda Residência.
 * Focada em Perguntas Frequentes (FAQ), suporte ao usuário e detalhes técnicos do ecossistema.
 */
export class AjudaPage {
    constructor() {
        this.container = document.getElementById('app-content');
        this.uiDetails = {
            faqCollapsed: false,
            regrasCollapsed: true,
            funcionalidadesCollapsed: true,
            privacidadeCollapsed: true,
            conexaoCollapsed: true
        };
    }

    async mount() {
        this.render();
        this.setupListeners();
    }

    render() {
        this.container.innerHTML = `
            <div class="info-page-container animate-fade-in">
                <header class="page-header">
                    <h1 class="page-title">
                        <i class="ph ph-question text-primary"></i> Central de Ajuda
                    </h1>
                </header>

                <div class="help-content-area">
                    
                    <!-- Destaque: Tutorial Inicial -->
                    <div class="info-card border-primary/10 bg-primary/5 text-center">
                        <h2 class="text-xl font-bold text-primary mb-2">Precisa de um guia rápido?</h2>
                        <p class="!text-center">Se você pulou o tutorial de boas-vindas ou quer ver os passos novamente, clique abaixo.</p>
                        <button id="btn-restart-tour" class="btn btn-primary mx-auto mt-4">
                            <i class="ph ph-play"></i> Iniciar Tour Interativo
                        </button>
                    </div>

                    <!-- FAQ Principal -->
                    <section class="info-card section-collapsible ${this.uiDetails.faqCollapsed ? 'collapsed' : ''}">
                        <div class="section-header flex items-center justify-between pointer" id="btn-toggle-faq">
                            <h2 class="info-card-title m-0"><i class="ph ph-chat-circle-dots"></i> Perguntas Frequentes (FAQ)</h2>
                            <i class="ph ph-caret-${this.uiDetails.faqCollapsed ? 'down' : 'up'} text-muted"></i>
                        </div>
                        
                        <div class="section-content" style="display: ${this.uiDetails.faqCollapsed ? 'none' : 'block'}">
                            <!-- Categoria: Primeiros Passos -->
                            <h3 class="faq-category-title"><i class="ph ph-rocket-launch"></i> Primeiros Passos</h3>
                            <div class="faq-container">
                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O que é o Agenda Residência?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>O Agenda Residência é um ecossistema colaborativo onde médicos e estudantes se ajudam a manter um calendário atualizado de provas de residência médica. As informações são mantidas e validadas por quem as usa.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Como eu começo a usar?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Basta explorar os editais na aba "Certames". Quando encontrar uma prova do seu interesse, clique no botão "Seguir". Isso fará com que todas as datas daquela prova apareçam automaticamente na sua aba "Minha Agenda".</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Por que a "Minha Agenda" está vazia?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Provavelmente porque você ainda não segue nenhum edital. Vá até a aba "Certames", procure pelas provas que pretende prestar e clique em "Seguir". Seus eventos aparecerão na agenda instantaneamente.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Como atualizo meu nome ou ícone?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Na aba "Minhas Informações", clique no seu nome ou no emoji de avatar. Você pode escolher um apelido e um ícone que te represente nas votações. Lembre-se: sua foto real não é enviada para ninguém por questões de privacidade.</p>
                                    </div>
                                </div>
                            </div>

                            <!-- Categoria: Uso da Agenda -->
                            <h3 class="faq-category-title"><i class="ph ph-calendar-check"></i> Uso da Agenda e Certames</h3>
                            <div class="faq-container">
                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O que significa "Seguir" um edital?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Seguir significa que você quer acompanhar aquela prova de perto. O app irá filtrar apenas as datas e eventos (inscrições, provas, resultados) dos editais que você segue para não poluir sua agenda com provas que você não fará.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Como filtrar editais por especialidade?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Na aba "Programas", você pode buscar por uma especialidade (ex: "Dermatologia"). O app listará todas as instituições que oferecem vagas para aquela área, permitindo que você vá direto ao edital que te interessa.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O que são as "Subetapas" de um edital?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Muitas vezes um evento (como "Prova Objetiva") tem detalhes importantes como "Publicação do Local" ou "Prazo de Recurso". Cadastramos essas informações como subetapas para que você tenha um controle detalhado de tudo o que precisa fazer.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O app funciona offline?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Sim! Quase tudo funciona sem internet. Você pode consultar sua agenda, ver editais já baixados e até preparar sugestões. Quando você se conectar, o app sincronizará suas mudanças com o restante da rede automaticamente.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O que é "Importação em Lote"?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>É uma ferramenta avançada para quando um edital novo é publicado. Ela permite colar o texto do edital e usar uma Inteligência Artificial para extrair todas as datas, vagas e programas de uma só vez, facilitando muito o trabalho de cadastro.</p>
                                    </div>
                                </div>
                            </div>

                            <!-- Categoria: Colaboração -->
                            <h3 class="faq-category-title"><i class="ph ph-users-three"></i> Colaboração e Votações</h3>
                            <div class="faq-container">
                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Como faço para sugerir uma correção ou inclusão?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Por toda a plataforma, você verá ícones de Criar (<i class="ph ph-plus"></i>) e Editar (<i class="ph ph-pencil"></i>). Ao clicar, você preenche os novos dados e uma sugestão é enviada para a aba "Votações" para ser avaliada pela comunidade.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Vi uma informação errada. Como reportar?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>A melhor forma de "reportar" é sugerindo a correção! Clique no ícone de editar no campo que está errado, coloque a informação correta e descreva na justificativa: "Corrigindo data conforme retificação do edital". A comunidade verá sua sugestão e aprovará se estiver correta.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O que é o sistema de "Votações"?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>É como a comunidade decide o que é verdade. Toda mudança sugerida precisa ser aprovada por outros usuários. Se a maioria concordar que a sua informação está correta, ela é aplicada automaticamente para todos os usuários do app.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Como funcionam as "Justificativas" nas votações?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Sempre que você sugere uma mudança, precisa explicar o porquê. Uma boa justificativa é citar a fonte, como: "Página 12 do edital retificado". Isso ajuda os outros usuários a confiarem na sua informação e votarem "Sim" mais rápido.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Quanto tempo demora para uma mudança ser aprovada?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Depende da urgência e do número de usuários online. Uma sugestão é aprovada assim que atinge o quórum mínimo (geralmente 5 votos) e o percentual de consenso necessário (ex: 50% para novas inclusões). Se não atingir o quórum, ela expira em 24 horas.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O que acontece se ninguém votar na minha sugestão?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Se uma sugestão não atingir o número mínimo de votos em 24 horas, ela é considerada "expirada" e descartada. Se isso acontecer, verifique se a sua justificativa foi clara e tente sugerir novamente em um horário com mais usuários online.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Sugeri algo e foi rejeitado. O que fiz de errado?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Não leve para o lado pessoal! Geralmente uma rejeição ocorre por: 1) Justificativa pouco clara; 2) Dados incompletos; 3) Outro usuário enviou uma correção mais precisa ao mesmo tempo. Observe o que foi aprovado no lugar e tente seguir o padrão de qualidade da comunidade.</p>
                                    </div>
                                </div>
                            </div>

                            <!-- Categoria: Ética e Qualidade -->
                            <h3 class="faq-category-title"><i class="ph ph-scales"></i> Ética, Conduta e Qualidade</h3>
                            <div class="faq-container">
                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Quem é o responsável final pela qualidade dos dados?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>A responsabilidade é compartilhada. O autor da sugestão responde pela informação, mas você, ao votar, torna-se co-responsável pela validação. O Agenda Residência é um esforço coletivo para que ninguém perca sua residência por falta de informação correta.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Como ser um "Votante" consciente?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Não vote por impulso ou apenas para "limpar" sua tela. O Agenda Residência não é uma rede social de "likes", é uma base de dados crítica. Antes de aprovar, confira a informação no site da instituição. Um voto errado pode levar a perdas de prazos de uma prova.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O que devo conferir antes de votar "Sim"?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Sempre verifique três pontos: 1) A data e hora (atenção a fusos horários); 2) Se o link ou nome da instituição está correto; 3) Se a alteração condiz com o edital mais recente (retificação). Na dúvida, não vote ou rejeite sem uma justificativa clara. Se você não sabe ou não tem tempo para conferir, melhor ignorar a sugestão.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O que é considerado um "Bom Voto"?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Um bom voto é baseado em evidência. Se você não conhece aquele edital específico, não precisa votar nele. Foque em validar os certames que você está acompanhando ou que conhece bem. No Agenda Residência, a qualidade do voto vale muito mais do que a quantidade.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Qual a ética esperada no uso do sistema?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Esperamos honestidade técnica e respeito. Use os campos de texto apenas para informações úteis à medicina e aos concursos. Comentários ofensivos ou uso do sistema para outros fins podem levar à desconsideração automática dos seus votos pelo protocolo de integridade da rede.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Por que a Justificativa é tão importante?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>A justificativa é o seu "cartão de visitas" para os outros usuários. Uma explicação como "Conforme página 5 do edital de retificação publicado hoje" passa muito mais confiança e agiliza a aprovação da sua sugestão do que um texto vazio ou genérico.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Como lidar com Retificações de editais?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Editais mudam o tempo todo. Se você percebeu que uma data foi alterada oficialmente, não espere por ninguém: clique em editar, insira o dado correto e avise na justificativa: "Retificação 02 disponível no site". A agilidade na correção é o que mantém o app útil para todos.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Como manter os Programas organizados?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Ao sugerir uma especialidade, use sempre o nome oficial (ex: "Clínica Médica" em vez de apenas "Clínica"). Isso evita duplicidade e ajuda outros colegas a encontrarem as vagas corretamente através dos filtros de busca.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O que acontece com quem tenta inserir dados falsos?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>O sistema possui um "Sistema Imune" baseado em consenso. Se vários usuários (ou dispositivos de alta confiança conhecidos como Supernodes) identificarem um dado como malicioso ou spam, o sistema executa uma "extirpação", apagando a informação de toda a rede para evitar que o erro se espalhe.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>É permitido fazer propaganda ou anúncios no app?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p><strong>Não.</strong> O Agenda Residência é um espaço estritamente técnico e acadêmico. É terminantemente proibido o uso de campos de cadastro ou justificativas para promoção de cursos, venda de apostilas, links de afiliados, pirataria, golpes ou qualquer forma de spam. Referencie o edital ou a banca diretamente, evitando links disponibilizados por terceiros ou fontes não oficiais. Usuários maliciosos ou que utilizarem o sistema para fins ilícitos terão suas contas banidas.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O que fazer com editais ou instituições que não existem mais?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p><strong>Sugira a exclusão.</strong> Manter a base de dados limpa é tão importante quanto adicionar dados novos. Se você sabe que uma instituição encerrou suas atividades, que um edital foi cancelado definitivamente ou que não será mais atualizado, use o ícone de lixeira (<i class="ph-light ph-trash"></i>) para propor a remoção. Isso ajuda a manter a rede leve e evita que outros usuários percam tempo com informações obsoletas.</p>
                                    </div>
                                </div>
                            </div>

                            <!-- Categoria: Tecnologia -->
                            <h3 class="faq-category-title"><i class="ph ph-shield-check"></i> Tecnologia e Privacidade</h3>
                            <div class="faq-container">
                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>E minha privacidade?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Sua privacidade é um dos nossos pilares. Nenhum dado privado sai do seu aparelho. Os certames que você segue, o seu perfil na prova, as etapas que você concluiu, tudo isso fica unica e exclusivamente no seu aparelho. Não há um servidor central que possa ser invadido para roubar suas informações.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O que é "Sincronização Direta" (P2P)?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>É uma tecnologia que permite que seu dispositivo converse diretamente com o de outros usuários para trocar atualizações, sem passar por um servidor central. Isso garante que o app nunca saia do ar e protege sua privacidade.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Como sincronizo meus dados entre dispositivos?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Vá em "Minhas Informações" no seu dispositivo principal e clique em "Parear Dispositivo". Um código será gerado. No segundo dispositivo, digite esse código na mesma tela. Eles se conectarão diretamente (P2P) para mesclar seus favoritos e perfis de forma segura e privada.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O que é o "Modo Nuvem"?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>É um sistema de apoio que guarda cópias dos dados públicos. Ele garante que, mesmo que você seja o único usuário online no momento, você ainda consiga baixar atualizações que outros colegas enviaram para a rede anteriormente.</p>
                                    </div>
                                </div>
                            </div>

                            <!-- Categoria: Sobre o Projeto -->
                            <h3 class="faq-category-title"><i class="ph ph-info"></i> Sobre o Projeto</h3>
                            <div class="faq-container">
                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O app é gratuito?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Sim, e eu espero que continue sendo. Atualmente o app não exige qualquer pagamento de licença ou de assinatura, mas ele conta com suas doações para continuar operando. <a href="javascript:void(0)" id="link-open-donate" class="text-primary hover:underline font-bold">Faça sua doação</a> no ícone de coração no menu lateral.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>O app é oficial das instituições?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Não. O Agenda Residência é uma ferramenta independente e colaborativa. Embora a comunidade preze pela precisão, a palavra final é sempre do edital oficial. O app serve como um facilitador e lembrete.</p>
                                    </div>
                                </div>

                                <div class="faq-item">
                                    <button class="faq-question">
                                        <strong>Como participar da comunidade no Telegram?</strong>
                                        <i class="ph ph-caret-down"></i>
                                    </button>
                                    <div class="faq-answer">
                                        <p>Temos um grupo onde discutimos melhorias no app e ajudamos com dúvidas técnicas. O link está disponível no rodapé da página "Sobre". Participe para ajudar a moldar o futuro da ferramenta!</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    <!-- Regras de Funcionamento -->
                    <section class="info-card section-collapsible ${this.uiDetails.regrasCollapsed ? 'collapsed' : ''}">
                        <div class="section-header flex items-center justify-between pointer" id="btn-toggle-regras">
                            <h2 class="info-card-title m-0">⚖️ Regras de Funcionamento</h2>
                            <i class="ph ph-caret-${this.uiDetails.regrasCollapsed ? 'down' : 'up'} text-muted"></i>
                        </div>
                        <div class="section-content" style="display: ${this.uiDetails.regrasCollapsed ? 'none' : 'block'}">
                            <p>
                                Toda mudança no ecossistema da Agenda é <strong>decidida pela comunidade</strong>. O sistema utiliza <strong>Consenso Distribuído</strong> com regras específicas para garantir a <strong>integridade dos dados</strong>:
                            </p>
                            <div class="info-grid">
                                <div class="info-grid-item text-center">
                                    <span class="block uppercase text-muted mb-1 text-[10px] font-bold tracking-wider">Criação</span>
                                    <span class="text-2xl font-bold text-primary">50%</span>
                                    <span class="block text-muted mt-1 text-xs">Metade dos votos</span>
                                </div>
                                <div class="info-grid-item text-center">
                                    <span class="block uppercase text-muted mb-1 text-[10px] font-bold tracking-wider">Edição</span>
                                    <span class="text-2xl font-bold text-primary">33%</span>
                                    <span class="block text-muted mt-1 text-xs">1/3 dos votos</span>
                                </div>
                                <div class="info-grid-item text-center">
                                    <span class="block uppercase text-muted mb-1 text-[10px] font-bold tracking-wider">Exclusão</span>
                                    <span class="text-2xl font-bold text-primary">66%</span>
                                    <span class="block text-muted mt-1 text-xs">2/3 dos votos</span>
                                </div>
                            </div>
                            <ul class="info-list">
                                <li>
                                    <span class="bullet text-primary">●</span>
                                    <span><strong>Quórum Mínimo:</strong> Uma votação só é válida após atingir pelo menos <strong>5 votos</strong>. 🗳️</span>
                                </li>
                                <li>
                                    <span class="bullet text-primary">●</span>
                                    <span><strong>Duração e Consenso:</strong> As votações duram até 24h, mas são encerradas <strong>imediatamente</strong> assim que o quórum e o percentual necessário são atingidos. ⏱️</span>
                                </li>
                                <li>
                                    <span class="bullet text-primary">●</span>
                                    <span><strong>Justificativa Técnica:</strong> É <strong>obrigatório</strong> descrever o motivo da alteração (máx. 140 caracteres) para orientar os pares. 📝</span>
                                </li>
                            </ul>
                        </div>
                    </section>

                    <!-- Principais Funcionalidades -->
                    <section class="info-card section-collapsible ${this.uiDetails.funcionalidadesCollapsed ? 'collapsed' : ''}">
                        <div class="section-header flex items-center justify-between pointer" id="btn-toggle-funcionalidades">
                            <h2 class="info-card-title m-0">🚀 Principais Funcionalidades</h2>
                            <i class="ph ph-caret-${this.uiDetails.funcionalidadesCollapsed ? 'down' : 'up'} text-muted"></i>
                        </div>
                        <div class="section-content" style="display: ${this.uiDetails.funcionalidadesCollapsed ? 'none' : 'block'}">
                            <div class="info-grid">
                                <div class="info-grid-item">
                                    <h4>📅 Minha Agenda</h4>
                                    <p>Acompanhe <strong>apenas os certames que você marcou interesse</strong>. Tenha uma <strong>linha do tempo clara</strong> de provas e inscrições personalizada.</p>
                                </div>
                                <div class="info-grid-item">
                                    <h4>🏠 Certames</h4>
                                    <p>Explore <strong>todos os editais disponíveis</strong> no ecossistema. Veja detalhes de instituições e programas.</p>
                                </div>
                                <div class="info-grid-item">
                                    <h4>🗳️ Votações</h4>
                                    <p>O <strong>coração do app</strong>. Aqui você <strong>aprova ou rejeita propostas</strong> da comunidade.</p>
                                </div>
                                <div class="info-grid-item">
                                    <h4>🏢 Instituições</h4>
                                    <p>Veja o catálogo completo de instituições médicas, seus detalhes e todos os editais cadastrados para cada uma.</p>
                                </div>
                                <div class="info-grid-item">
                                    <h4>🩺 Programas</h4>
                                    <p>Consulte a lista de especialidades e seus requisitos.</p>
                                </div>
                                <div class="info-grid-item">
                                    <h4>👤 Minhas Informações</h4>
                                    <p>Gerencie sua <strong>identidade na rede</strong> e controle seus <strong>dados locais</strong>.</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    <!-- Privacidade e Sincronização -->
                    <section class="info-card section-collapsible ${this.uiDetails.privacidadeCollapsed ? 'collapsed' : ''}">
                        <div class="section-header flex items-center justify-between pointer" id="btn-toggle-privacidade">
                            <h2 class="info-card-title m-0">🔐 Privacidade e Sincronização</h2>
                            <i class="ph ph-caret-${this.uiDetails.privacidadeCollapsed ? 'down' : 'up'} text-muted"></i>
                        </div>
                        <div class="section-content" style="display: ${this.uiDetails.privacidadeCollapsed ? 'none' : 'block'}">
                            <p>
                                Por ser uma aplicação <strong>focada em privacidade</strong>, seus dados pessoais (preferências da agenda, apelido e avatar) são armazenados <strong>exclusivamente no seu dispositivo atual</strong>. 📱
                            </p>
                            <p>
                                <strong>🌐 Natureza Replicativa:</strong> As informações (como novos editais ou votos) se <strong>espalham</strong> quando os usuários se conectam entre si. Se você está <strong>offline</strong> ou sozinho na rede, poderá ver apenas os dados que já foram <strong>sincronizados anteriormente</strong> no seu dispositivo.
                            </p>
                            <p>
                                <strong>⚠️ Limitação de Cross-Device:</strong> Seus dados pessoais não aparecem automaticamente em novos aparelhos. Para sincronizá-los, acesse <a href="#/perfil" class="text-primary hover:underline font-bold">Minhas Informações</a> em ambos os dispositivos simultaneamente. Clique em <strong>Criar Pareamento</strong> em um deles e aponte a câmera ou digite o código no outro. Seus dados serão mesclados de forma segura, direta e privada.
                            </p>
                        </div>
                    </section>

                    <!-- Modos de Conexão -->
                    <section class="info-card section-collapsible ${this.uiDetails.conexaoCollapsed ? 'collapsed' : ''}">
                        <div class="section-header flex items-center justify-between pointer" id="btn-toggle-conexao">
                            <h2 class="info-card-title m-0">🌐 Modos de Conexão</h2>
                            <i class="ph ph-caret-${this.uiDetails.conexaoCollapsed ? 'down' : 'up'} text-muted"></i>
                        </div>
                        <div class="section-content" style="display: ${this.uiDetails.conexaoCollapsed ? 'none' : 'block'}">
                            <p>
                                O sistema utiliza uma arquitetura híbrida para garantir que você nunca fique sem informação:
                            </p>
                            <div class="info-list space-y-4">
                                <div class="flex gap-3">
                                    <div class="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                                        <span class="text-green-700 font-bold text-xs">P2P</span>
                                    </div>
                                    <div>
                                        <h4 class="font-bold text-primary">Conexão Direta</h4>
                                        <p class="!text-left text-sm opacity-80">
                                            É o estado ideal. Seus dados são trocados diretamente com outros usuários online agora. É a forma mais rápida, segura e privada de colaborar.
                                        </p>
                                    </div>
                                </div>

                                <div class="flex gap-3">
                                    <div class="w-8 h-8 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
                                        <span class="text-yellow-700 font-bold text-xs">🔍</span>
                                    </div>
                                    <div>
                                        <h4 class="font-bold text-primary">Single-Channel Survivor</h4>
                                        <p class="!text-left text-sm opacity-80">
                                            Nosso motor de rede inteligente desliga conexões desnecessárias em celulares para <strong>economizar sua bateria</strong>, mantendo apenas o mínimo para não perder o contato com a malha.
                                        </p>
                                    </div>
                                </div>
                                <div class="flex gap-3">
                                    <div class="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                                        <span class="text-purple-700 font-bold text-xs">💻</span>
                                    </div>
                                    <div>
                                        <h4 class="font-bold text-primary">Supernodes (Desktops)</h4>
                                        <p class="!text-left text-sm opacity-80">
                                            Computadores atuam como pilares da rede, mantendo sinalizações constantes para ajudar novos usuários a se encontrarem, permitindo que os celulares descansem.
                                        </p>
                                    </div>
                                </div>
                                <div class="flex gap-3">
                                    <div class="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                                        <span class="text-blue-700 font-bold text-xs text-center">☁️</span>
                                    </div>
                                    <div>
                                        <h4 class="font-bold text-primary">Modo Nuvem</h4>
                                        <p class="!text-left text-sm opacity-80">
                                            Se você estiver sozinho na rede, o sistema busca na nuvem as atualizações enviadas por outros usuários anteriormente, garantindo que nada escape.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                </div>

                <footer class="text-center mt-12 mb-12">
                     <a href="#/sobre" class="text-muted hover:text-primary transition-colors text-sm">
                        <i class="ph ph-arrow-left"></i> Voltar para a página Sobre
                    </a>
                </footer>
            </div>
        `;
    }

    setupListeners() {
        document.getElementById('btn-restart-tour')?.addEventListener('click', async () => {
            const { UserOnboarding } = await import('../components/ui/UserOnboarding.js');
            localStorage.removeItem('agenda_onboarding_done');
            UserOnboarding.start();
        });

        // Abrir modal de doação pelo link no texto
        document.getElementById('link-open-donate')?.addEventListener('click', (e) => {
            e.preventDefault();
            const overlay = document.getElementById('donate-modal-overlay');
            if (overlay) overlay.classList.add('active');
        });

        // FAQ Collapsible Logic (Individual questions)
        this.container.querySelectorAll('.faq-question').forEach(button => {
            button.addEventListener('click', () => {
                const item = button.closest('.faq-item');
                const isActive = item.classList.contains('active');

                this.container.querySelectorAll('.faq-item.active').forEach(activeItem => {
                    if (activeItem !== item) activeItem.classList.remove('active');
                });

                item.classList.toggle('active');
            });
        });

        // Section Collapsible Logic
        const sections = [
            { id: 'btn-toggle-faq', key: 'faqCollapsed' },
            { id: 'btn-toggle-regras', key: 'regrasCollapsed' },
            { id: 'btn-toggle-funcionalidades', key: 'funcionalidadesCollapsed' },
            { id: 'btn-toggle-privacidade', key: 'privacidadeCollapsed' },
            { id: 'btn-toggle-conexao', key: 'conexaoCollapsed' }
        ];

        sections.forEach(s => {
            document.getElementById(s.id)?.addEventListener('click', () => {
                this.uiDetails[s.key] = !this.uiDetails[s.key];
                this.render();
                this.setupListeners();
            });
        });
    }
}
