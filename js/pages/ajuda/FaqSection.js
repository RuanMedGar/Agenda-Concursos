/**
 * FaqSection.js
 * Subcomponente de FAQ da Central de Ajuda.
 */
export const FaqSection = {
    /**
     * Renderiza o HTML da seção de FAQ.
     * @param {boolean} collapsed - Se a seção está recolhida ou não.
     * @returns {string} HTML markup.
     */
    render(collapsed) {
        return `
            <!-- FAQ Principal -->
            <section class="info-card section-collapsible ${collapsed ? 'collapsed' : ''}">
                <div class="section-header flex items-center justify-between pointer" id="btn-toggle-faq">
                    <h2 class="info-card-title m-0"><i class="ph ph-chat-circle-dots"></i> Perguntas Frequentes (FAQ)</h2>
                    <i class="ph ph-caret-${collapsed ? 'down' : 'up'} text-muted"></i>
                </div>
                
                <div class="section-content" style="display: ${collapsed ? 'none' : 'block'}">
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
        `;
    }
};
