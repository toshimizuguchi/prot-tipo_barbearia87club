# Como conectar o site ao Google Agenda da Barbearia 87 Club

O sistema de agendamento já funciona imediatamente em **dois níveis**:

1. **Modo imediato (já ativo):** o cliente escolhe serviço(s), barbeiro, data e horário, confirma no site e abre o evento preenchido diretamente no **Google Agenda** (ou baixa o convite `.ics`).
2. **Modo automático completo (grátis via Google Apps Script):** o site lê em tempo real os horários já ocupados no Google Agenda da barbearia e cria o evento automaticamente na agenda assim que o cliente confirma.

---

## Passo a passo para ativar o Modo Automático (5 minutos, 100% gratuito)

1. Acesse [script.google.com](https://script.google.com) logado na conta Google da **Barbearia 87 Club**.
2. Clique em **Novo projeto** e dê o nome `Agendamento Barbearia 87 Club`.
3. Apague o código inicial e cole todo o conteúdo do arquivo [`google-apps-script/Code.gs`](google-apps-script/Code.gs).
4. Clique em **Implantar → Nova implantação**:
   - Tipo: **App da Web**
   - Executar como: **Eu (conta da barbearia)**
   - Quem pode acessar: **Qualquer pessoa**
   - Clique em **Implantar** e autorize o acesso ao Google Agenda.
5. Copie a **URL do App da Web** gerada (termina com `/exec`) e cole no arquivo `script.js`, dentro de `GOOGLE_CALENDAR_CONFIG`:

```js
const GOOGLE_CALENDAR_CONFIG = {
  businessName: 'Barbearia 87 Club',
  location: 'Rua São João del-Rei, 124 - Loja 3, Bosque dos Eucaliptos, São José dos Campos - SP, 12233-190',
  timeZone: 'America/Sao_Paulo',
  calendarEmail: 'suabarbearia@gmail.com', // opcional: e-mail da barbearia
  appsScriptUrl: 'https://script.google.com/macros/s/SUA_URL_AQUI/exec',
  slotStepMinutes: 30
};
```

Pronto! A partir desse momento:
- Horários já marcados no Google Agenda da barbearia ficam bloqueados automaticamente no site;
- Novos agendamentos feitos no site aparecem instantaneamente no Google Agenda da barbearia (e enviam convite para o e-mail do cliente, se preenchido).
