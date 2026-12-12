import { Link, createFileRoute } from "@tanstack/react-router";
import { Lock, ShieldCheck, Trash2 } from "lucide-react";
import { AppShell, PageBanner } from "@/components/AppShell";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Orçamento PC · Política de dados" },
      {
        name: "description",
        content: "O que o Orçamento PC guarda, onde fica, quem pode ver e como apagar seus dados.",
      },
    ],
  }),
  component: PrivacidadePage,
});

function PrivacidadePage() {
  return (
    <AppShell narrow>
      <PageBanner
        eyebrow="Transparência"
        title="Política de dados"
        description="Em poucas palavras: só guardamos o que você digita no site, só você vê, e você pode apagar tudo quando quiser."
        badges={[
          { icon: <Lock className="h-3.5 w-3.5" />, label: "Senha embaralhada" },
          { icon: <ShieldCheck className="h-3.5 w-3.5" />, label: "Só você vê" },
          { icon: <Trash2 className="h-3.5 w-3.5" />, label: "Apague quando quiser" },
        ]}
      />

      <section className="pc-card politica">
        <h2>1. Usar sem conta</h2>
        <p>
          Dá para montar um orçamento sem criar conta. Nesse caso, nada é enviado para a internet: o
          orçamento fica só na memória desta aba e <b>some ao fechar ou recarregar a página</b>. O
          site avisa quando você tem um orçamento que ainda não está salvo. Histórico e notas
          precisam de conta.
        </p>

        <h2>2. O que guardamos quando você tem conta</h2>
        <table className="politica-tabela">
          <thead>
            <tr>
              <th>Dado</th>
              <th>Para quê</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>E-mail e senha</td>
              <td>
                Entrar na conta e recuperar a senha. A senha é guardada <b>embaralhada</b> (hash):
                nem nós conseguimos lê-la.
              </td>
            </tr>
            <tr>
              <td>Nome (opcional)</td>
              <td>Mostrar no topo do site e o Atlas chamar você pelo nome.</td>
            </tr>
            <tr>
              <td>Orçamento em edição e orçamento máximo</td>
              <td>Continuar de onde parou, em qualquer aparelho.</td>
            </tr>
            <tr>
              <td>Histórico de orçamentos</td>
              <td>Recuperar, comparar e exportar orçamentos antigos (até 500 por conta).</td>
            </tr>
            <tr>
              <td>Notas</td>
              <td>O seu bloco de notas com salvamento automático.</td>
            </tr>
            <tr>
              <td>Conversa com o Atlas e preferências</td>
              <td>Manter a conversa e opções como avisos ocultos e formato de exportação.</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-2">
          Não pedimos CPF, telefone, endereço nem dados de pagamento. O site não tem anúncios, não
          usa cookies de rastreamento e não vende nem compartilha dados com ninguém.
        </p>

        <h2>3. Onde os dados ficam</h2>
        <p>
          Num banco de dados do <b>Supabase</b>, serviço de nuvem usado pelo site, com conexão
          criptografada (HTTPS). No seu aparelho ficam só a escolha de tema (claro/escuro) e o
          &ldquo;crachá&rdquo; que mantém você conectado.
        </p>

        <h2>4. Quem pode ver</h2>
        <ul>
          <li>
            <b>Você</b>, depois de entrar na conta.
          </li>
          <li>
            <b>Outras pessoas não</b>: o banco tem regras de segurança que só deixam cada conta ler
            e alterar os próprios dados. Nem quem tem conta no site consegue ver a sua.
          </li>
          <li>
            <b>O responsável pelo site</b> tem acesso técnico ao painel do banco, como em qualquer
            serviço online, e só usa para manutenção, correção de problemas ou se a lei exigir.
            Nunca para olhar orçamentos por curiosidade ou repassar a terceiros.
          </li>
        </ul>

        <h2>5. O assistente Atlas</h2>
        <p>
          O Atlas responde com textos do próprio site, sem IA externa. Suas perguntas não são
          enviadas para nenhum serviço de inteligência artificial. Quando você usa o botão de copiar
          um pedido para uma IA, é você quem escolhe colar o texto em outro site.
        </p>

        <h2>6. Apagar seus dados</h2>
        <ul>
          <li>
            Cada item pode ser apagado na própria página: Início, Histórico, Notas e no Atlas.
          </li>
          <li>
            Em <Link to="/conta">Conta</Link>, o botão <b>Excluir conta e dados</b> apaga a conta e
            tudo o que está nela, na hora e para sempre.
          </li>
          <li>Ao sair da conta, nada fica salvo neste aparelho.</li>
        </ul>

        <h2>7. Versões antigas do site</h2>
        <p>
          Antes, o site guardava tudo só no navegador. Se ainda houver dados assim no seu aparelho,
          o site oferece levá-los para a sua conta ao entrar (e então apaga do navegador) ou
          apagá-los direto.
        </p>

        <h2>8. Mudanças e dúvidas</h2>
        <p>
          Se esta política mudar, a nova versão aparece nesta página. Dúvidas? Pergunte ao Atlas ou
          veja a página <Link to="/sobre">Sobre</Link>. Última atualização: dezembro de 2026.
        </p>
      </section>
    </AppShell>
  );
}
