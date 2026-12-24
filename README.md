# Thalita & Lucas — site de casamento

Projeto funcional local (Node.js 24+ e SQLite, sem dependências npm). Site responsivo, cerimônia, contagem regressiva, confirmação de presença, lista de presentes e admin.

## Rodar no Windows
1. Extraia a pasta `thalita-lucas` para sua Área de Trabalho.
2. Abra o terminal dentro da pasta e execute `node --version` (requer Node.js 24 ou superior).
3. Execute `npm start` ou abra `INICIAR.bat`. Na primeira execução, o terminal exibirá uma senha aleatória para o painel. Guarde-a. Se preferir, antes do primeiro start defina no PowerShell `$env:ADMIN_PASSWORD = "uma-senha-forte-exclusiva"`.
4. Site: http://localhost:3000
5. Painel: http://localhost:3000/admin

O banco fica em `data/wedding.sqlite`, não incluído no ZIP. Faça backups com o servidor parado, guarde os dados em segurança e nunca publique a pasta data. A senha é armazenada como hash. Se perder a senha, não apague o banco de produção: solicite procedimento de recuperação.

## Fluxo
- Convidados confirmam presença ou ausência, informam contato e quantidade total.
- No painel, os noivos cadastram presentes simbólicos com valores e quantidade, editam ou ocultam presentes e exportam listas.
- Em Configurações Pix, cadastrem a chave e o titular. Recomenda-se chave aleatória em vez de informação pessoal. Confiram a conta pelo próprio aplicativo bancário.
- O convidado escolhe o presente, informa nome/contato, recebe valor e chave Pix e realiza a transferência no aplicativo do próprio banco.
- A reserva fica pendente e reduz a disponibilidade. O casal confere o extrato e confirma manualmente; pode cancelar pendências para liberar presentes. Não há QR dinâmico, comprovante automático, coleta de dados bancários ou movimentação pelo site.
- Valores são tratados em centavos; o painel soma apenas registros confirmados manualmente como recebidos. O status não é prova independente de pagamento.
- Não há presentes fictícios nem chave Pix de demonstração no projeto entregue.

## Próximos passos para publicar de verdade
O projeto escuta em localhost por padrão. Para uso externo, necessita hospedagem persistente, HTTPS, backup regular e revisão de segurança/privacidade. Configure HOST e PUBLIC_ORIGIN (URL HTTPS pública) no ambiente, e use um proxy HTTPS. Não use uma sessão local exposta à internet sem essa revisão. Além disso, definir política de privacidade/retenção e consentimento, regras de convidados e prevenção de registros duplicados. A confirmação de presença atual é aberta; não usa lista de convidados ou código individual. Reservas pendentes não expiram automaticamente e devem ser conciliadas/canceladas pelo casal. A confirmação automática de Pix requer contratação e integração com um PSP/banco que ofereça cobrança individual, identificador e webhook autenticado; não está implementada. Não publique a chave antes de validar titularidade e condições com os noivos.

## Estrutura
- server.js: HTTP, banco SQLite e APIs.
- public/: interface pública, admin, CSS e scripts.
- public/assets/: aquarela e referência visual aprovadas.
- test/: teste de integração.
