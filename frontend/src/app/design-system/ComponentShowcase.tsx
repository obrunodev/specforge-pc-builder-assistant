"use client";

import { Cpu, Layers, Plus, Sparkles } from "lucide-react";
import { useState } from "react";
import {
  Alert,
  BudgetSlider,
  Button,
  Chip,
  Drawer,
  EmptyState,
  GlassPanel,
  IconButton,
  Input,
  Modal,
  PRICE_BAND_LABELS,
  RISK_TIER_LABELS,
  Select,
  Skeleton,
  Stepper,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToastProvider,
  Tooltip,
  TooltipProvider,
  useToast,
} from "@/components/ui";

const DEMO_STEPS = [
  { id: "budget", label: "Orçamento" },
  { id: "use", label: "Uso" },
  { id: "risk", label: "Perfil" },
  { id: "review", label: "Revisão" },
];

function ShowcaseInner() {
  const { pushToast } = useToast();
  const [budget, setBudget] = useState(5000);
  const [resolution, setResolution] = useState("1080p");
  const [step, setStep] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <TooltipProvider>
      <section className="space-y-6">
        <h2 className="font-display text-fg-primary text-2xl font-semibold">
          Componentes Base do Design System
        </h2>

        {/* Buttons & Chips */}
        <GlassPanel className="space-y-5 p-6">
          <h3 className="font-display text-fg-primary text-lg font-semibold">
            Buttons, IconButton & Chips
          </h3>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              leftIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
            >
              Montar PC
            </Button>
            <Button variant="secondary">Ver alternativas</Button>
            <Button variant="ghost">Voltar</Button>
            <Button variant="danger">Excluir build</Button>
            <Button loading>Calculando...</Button>
            <Button disabled>Desabilitado</Button>
            <Tooltip content="Adicionar nova peça">
              <IconButton aria-label="Adicionar item" variant="glass">
                <Plus className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </Tooltip>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="max_performance" dot>
              {RISK_TIER_LABELS.max_performance}
            </Chip>
            <Chip tone="balanced" dot>
              {RISK_TIER_LABELS.balanced}
            </Chip>
            <Chip tone="zero_headache" dot>
              {RISK_TIER_LABELS.zero_headache}
            </Chip>
            <Chip tone="entry" mono>
              {PRICE_BAND_LABELS.entry}
            </Chip>
            <Chip tone="mainstream" mono>
              {PRICE_BAND_LABELS.mainstream}
            </Chip>
            <Chip tone="advanced" mono>
              {PRICE_BAND_LABELS.advanced}
            </Chip>
            <Chip tone="enthusiast" mono>
              {PRICE_BAND_LABELS.enthusiast}
            </Chip>
          </div>
        </GlassPanel>

        {/* Form Controls */}
        <GlassPanel className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-2">
          <div className="space-y-4">
            <h3 className="font-display text-fg-primary text-lg font-semibold">Inputs & Select</h3>
            <Input
              label="Nome da build"
              placeholder="Ex.: PC Gamer 1080p Equilibrado"
              hint="Você poderá editar o título ao salvar."
            />
            <Input
              label="Campo com erro"
              defaultValue="valor inválido"
              error="Informe um orçamento acima de R$ 2.000."
            />
            <Select
              label="Resolução alvo"
              value={resolution}
              onValueChange={setResolution}
              options={[
                { value: "1080p", label: "1080p Full HD", description: "Melhor custo-benefício" },
                { value: "1440p", label: "1440p Quad HD", description: "Mais nitidez e imersão" },
                { value: "4k", label: "4K Ultra HD", description: "Exige GPU avançada" },
              ]}
            />
          </div>

          <div className="space-y-4">
            <h3 className="font-display text-fg-primary text-lg font-semibold">
              Slider de Orçamento
            </h3>
            <BudgetSlider
              value={budget}
              onChange={setBudget}
              onHelpClick={() =>
                pushToast({
                  tone: "info",
                  title: "Dica de orçamento",
                  description: "Para 1080p fluido, a faixa Intermediário (R$ 4.000–6.500) é ideal.",
                })
              }
            />
          </div>
        </GlassPanel>

        {/* Stepper & Tabs */}
        <GlassPanel className="space-y-6 p-6">
          <h3 className="font-display text-fg-primary text-lg font-semibold">Stepper & Tabs</h3>
          <Stepper
            steps={DEMO_STEPS}
            currentIndex={step}
            maxVisitedIndex={2}
            onStepSelect={setStep}
          />
          <Tabs defaultValue="parts">
            <TabsList aria-label="Visualização do painel">
              <TabsTrigger value="parts">Peças</TabsTrigger>
              <TabsTrigger value="alerts">Alertas</TabsTrigger>
              <TabsTrigger value="overlay">Overlays</TabsTrigger>
            </TabsList>
            <TabsContent value="parts">
              <p className="text-fg-secondary text-sm">
                Lista estruturada das 8 peças da build com sincronia bidirecional com o 3D.
              </p>
            </TabsContent>
            <TabsContent value="alerts">
              <div className="space-y-3">
                <Alert
                  severity="info"
                  title="Nota de faixa"
                  message="Os links abaixo abrem buscas atualizadas nas lojas brasileiras."
                />
                <Alert
                  severity="warning"
                  title="Atualização de BIOS pode ser necessária"
                  message="Placas B550 mais antigas podem pedir atualização para CPUs Ryzen 5000."
                  suggestion="Verifique na descrição da loja se a BIOS já vem atualizada."
                  relatedSlots={["cpu", "motherboard"]}
                />
                <Alert
                  severity="critical"
                  title="Fonte abaixo do consumo recomendado"
                  message="O conjunto exige no mínimo 650 W com folga de segurança."
                  suggestion="Troque para uma fonte 650 W 80 Plus Bronze ou superior."
                  relatedSlots={["psu", "gpu"]}
                />
              </div>
            </TabsContent>
            <TabsContent value="overlay">
              <div className="flex flex-wrap gap-3">
                <Button variant="secondary" onClick={() => setModalOpen(true)}>
                  Abrir Modal
                </Button>
                <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
                  Abrir Drawer
                </Button>
                <Button
                  variant="secondary"
                  onClick={() =>
                    pushToast({
                      tone: "success",
                      title: "Build salva com sucesso",
                      description: "Você pode reabrir essa máquina quando quiser.",
                    })
                  }
                >
                  Disparar Toast
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </GlassPanel>

        {/* Skeleton & EmptyState */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <GlassPanel className="space-y-3 p-6">
            <h3 className="font-display text-fg-primary text-lg font-semibold">Skeleton</h3>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-16 w-full" />
          </GlassPanel>
          <EmptyState
            icon={<Cpu className="h-5 w-5" aria-hidden="true" />}
            title="Nenhuma build montada ainda"
            description="Responda às perguntas do assistente para montar e visualizar seu PC em 3D."
            action={
              <Button size="sm" leftIcon={<Layers className="h-4 w-4" aria-hidden="true" />}>
                Iniciar assistente
              </Button>
            }
          />
        </div>

        <Modal
          open={modalOpen}
          onOpenChange={setModalOpen}
          title="Confirmar ação"
          description="Exemplo de diálogo acessível com focus trap e fechamento por Escape."
          footer={
            <>
              <Button variant="ghost" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button variant="primary" onClick={() => setModalOpen(false)}>
                Confirmar
              </Button>
            </>
          }
        >
          <p className="text-fg-secondary text-sm">
            Nenhum diálogo nativo do navegador deve ser utilizado na interface do SpecForge.
          </p>
        </Modal>

        <Drawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          title="Minhas builds"
          description="Drawer lateral para histórico de configurações salvas."
        >
          <EmptyState
            title="Sem builds salvas"
            description="Quando você salvar uma recomendação, ela aparecerá aqui."
          />
        </Drawer>
      </section>
    </TooltipProvider>
  );
}

export function ComponentShowcase() {
  return (
    <ToastProvider>
      <ShowcaseInner />
    </ToastProvider>
  );
}
