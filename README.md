<p align="center">
  <img 
    src="https://i.imgur.com/aXiYyi4.png"
    alt="Logo MedLife"
    width="150px"
  >
</p>

<h1 align="center">
Movee.</h1>

Um banco digital de demonstração com site institucional e painel do cliente, focado em abertura de conta, autenticação segura no navegador e operações financeiras como Pix, boletos, cartões e investimentos.

---
## Capturas de tela
<p align="center">
  <img 
    src="https://i.imgur.com/5jWjHBy.png"
    alt="Tela inicial"
    width="800px"
  >
  <img 
    src="https://i.imgur.com/Hh2adXH.png"
    alt="Tela de cadastro"
    width="800px"
  >
  <img 
    src="https://i.imgur.com/BR22Y6D.png"
    alt="Tela de login"
    width="800px"
  >
  <img 
    src="https://i.imgur.com/hOTw7Yc.png"
    alt="Tela do cliente"
    width="800px"
  >
  <img 
    src="https://i.imgur.com/g9MMlvW.png"
    alt="Tela de cartões"
    width="800px"
  >
  </p>
  <p align="center">
  <img 
    src="https://i.imgur.com/Snx3aaD.png"
    alt="Tela inicial versão mobile"
    width="200px"
  >
  <img 
    src="https://i.imgur.com/0EM0D1A.png"
    alt="Tela de login verão mobile"
    width="200px"
  >
  <img 
    src="https://i.imgur.com/eyFah9c.png"
    alt="Tela do cliente versão mobile"
    width="200px"
  >
  </p>

---

## Descrição do projeto

O **Movee.** é um projeto front-end completo, feito em HTML, CSS e JavaScript puro, que simula a experiência de um banco digital. Ele reúne um site institucional (Pessoa Física, Pessoa Jurídica, Sobre, Carreiras, Ajuda e Termos) e uma área logada, com cadastro de clientes via CPF ou CNPJ, login com proteção contra tentativas excessivas e um painel financeiro funcional.

```text
Aviso: este é um protótipo para portfólio. Os dados ficam no localStorage do navegador e nenhuma operação é real. Um banco de verdade exige um back-end seguro para autenticação, saldo e transações.
```
---


## Funcionalidades

* **Cadastro Validado:** Abertura de conta em etapas para CPF ou CNPJ (inclusive CNPJ alfanumérico), com validação de dígitos verificadores, nome, e-mail e política de senha forte.
* **Autenticação Segura no Navegador:** Senhas protegidas com hash PBKDF2-SHA256 e sal individual, bloqueio temporário após 5 tentativas inválidas, mensagens de erro genéricas e encerramento automático da sessão por inatividade (10 minutos).
* **Recuperação e Troca de Senha:** Redefinição pela tela de login (modo protótipo) e alteração de senha dentro do painel.
* **Painel do Cliente: Visão geral com:**
    * Saldo disponível, fatura atual e total investido.
    * Gráfico de despesas dos últimos 6 meses calculado a partir das transações reais.
    * Botão para ocultar ou exibir todos os valores.
    * Notificações e menu de perfil.
* **Pix e Cobranças:** Transferência entre clientes Movee por CPF/CNPJ e geração de códigos de cobrança que podem ser pagos por outro cliente.
* **Boletos:** Pagamento por linha digitável, com leitura do valor e bloqueio de pagamento duplicado.
* **Cartões:** Bloqueio e desbloqueio, ajuste de limite, geração de cartões virtuais (número com algoritmo de Luhn), simulação de compra no crédito e pagamento de fatura.
* **Investimentos:** Aplicação e resgate em CDB de liquidez diária, com simulação e rendimento diário estimado.
* **Extrato Completo:** Filtro por entradas e saídas e detalhes de cada transação.
* **Acessibilidade:** Alto contraste, ajuste de tamanho de fonte com preferências salvas e tradução em Libras (VLibras).
* **Páginas Institucionais:** Termos de Uso, Política de Privacidade (LGPD), Política de Segurança, Central de Ajuda e Ouvidoria.

---

## 📁 Estrutura do projeto

```text
📁 MOVEE-BANK
├── 📁 assets
│   └── 📄 favicon.svg
├── 📁 css
│   ├── 📄 global.css           
│   ├── 📄 produtos.css         
│   ├── 📄 institucional.css
│   ├── 📄 para-voce.css           
│   ├── 📄 para-empresas.css         
│   ├── 📄 sobre.css
│   ├── 📄 carreiras.css           
│   ├── 📄 login.css         
│   ├── 📄 index.css
│   ├── 📄 cadastro.css              
│   └── 📄 dashboard.css
├── 📁 js
│   ├── 📄 global.js            
│   ├── 📄 components.js        
│   ├── 📄 auth.js
│   ├── 📄 cadastro.js            
│   ├── 📄 dashboard.js        
│   ├── 📄 login.js
│   ├── 📄 carreiras.js            
│   ├── 📄 produtos.js                       
│   └── 📄 index.js
├── 📄 index.html
├── 📄 sobre.html
├── 📄 cadastro.html
├── 📄 login.html
├── 📄 dashboard.html
├── 📄 carreiras.html
├── 📄 para-voce.html
├── 📄 para-empresas.html
├── 📄 termos.html
└── 📄 ajuda.html
```
---

## Como executar o projeto
### Pré-requisitos
* Um navegador moderno (Chrome, Edge, Firefox ou Safari).
* Um servidor local simples (a criptografia do login exige localhost ou HTTPS, então não abra os arquivos com duplo clique).

Não há dependências para instalar nem etapa de build.

### 1. Testando o painel
Acesse a aplicação no navegador

1. Clique em Abra sua conta e cadastre um CPF válido (gere um em um gerador de CPF de testes).
2. Faça login e, no menu Extrato, use Depositar (demonstração) para adicionar saldo fictício.
3. Para testar o Pix, crie uma segunda conta e transfira entre elas pelo CPF/CNPJ.


---

## Licença
Este projeto está sob a licença MIT. Consulte o arquivo [`LICENSE`](./LICENSE) para obter mais detalhes.
