"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Check,
  CircleAlert,
  Clock,
  Lightbulb,
  PlayCircle,
  RotateCcw,
  Trophy,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DataGate, PageHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Badge, Panel, ProgressBar } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { useCourseProgress, useSetLessonProgress } from "@/lib/api/hooks";
import { cn } from "@/lib/cn";
import {
  ALL_LESSONS,
  COURSE,
  nextLesson,
  type Block,
  type CourseProgress,
  type Lesson,
} from "@/lib/learning/course";
import { shouldReduceMotion } from "@/lib/gsap";

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-3.5 text-[15px] leading-relaxed text-fg/90">
      {blocks.map((b, i) => {
        if (b.type === "p") return <p key={i}>{b.text}</p>;
        if (b.type === "list")
          return (
            <ul key={i} className="space-y-1.5">
              {b.items.map((it) => (
                <li key={it} className="flex gap-2.5">
                  <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-pos/70" />
                  <span>{it}</span>
                </li>
              ))}
            </ul>
          );
        if (b.type === "tip")
          return (
            <p
              key={i}
              className="flex gap-2.5 rounded-xl border border-info/25 bg-info/[0.06] p-3.5 text-sm text-fg/90"
            >
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-info" />{" "}
              {b.text}
            </p>
          );
        if (b.type === "warn")
          return (
            <p
              key={i}
              className="flex gap-2.5 rounded-xl border border-warn/30 bg-warn/[0.06] p-3.5 text-sm text-fg/90"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-warn" />{" "}
              {b.text}
            </p>
          );
        return (
          <div
            key={i}
            className="rounded-xl border border-line bg-white/[0.03] p-3.5"
          >
            <p className="label-caps">{b.title}</p>
            <p className="mt-1 text-sm text-fg/90">{b.text}</p>
          </div>
        );
      })}
    </div>
  );
}

function Quiz({
  lesson,
  done,
  onPass,
}: {
  lesson: Lesson;
  done: boolean;
  onPass: (score: number) => void;
}) {
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    lesson.quiz.map(() => null),
  );
  const answered = answers.every((a) => a !== null);
  const score = answers.filter((a, i) => a === lesson.quiz[i].answer).length;

  return (
    <div className="space-y-4" data-testid="lesson-quiz">
      {lesson.quiz.map((q, qi) => {
        const picked = answers[qi];
        return (
          <div key={q.q}>
            <p className="text-sm font-medium text-fg">
              {qi + 1}. {q.q}
            </p>
            <div className="mt-2 grid gap-1.5">
              {q.options.map((o, oi) => {
                const correct = oi === q.answer;
                const chosen = picked === oi;
                return (
                  <button
                    key={o}
                    type="button"
                    disabled={picked !== null}
                    onClick={() =>
                      setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))
                    }
                    data-testid="quiz-answer"
                    className={cn(
                      "focus-ring flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                      picked === null
                        ? "border-line hover:border-line-strong hover:bg-white/[0.03]"
                        : correct
                          ? "border-pos/40 bg-pos/[0.08] text-pos"
                          : chosen
                            ? "border-neg/40 bg-neg/[0.08] text-neg"
                            : "border-line text-subtle",
                    )}
                  >
                    {o}
                    {picked !== null && correct && <Check className="size-4" />}
                    {chosen && !correct && <X className="size-4" />}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <p className="mt-1.5 text-xs text-muted">{q.explain}</p>
            )}
          </div>
        );
      })}
      {answered && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white/[0.02] p-3">
          <p className="text-sm text-fg">
            {score} de {lesson.quiz.length} certas.
          </p>
          {!done && (
            <Button
              size="sm"
              variant="primary"
              icon={<Check className="size-4" />}
              onClick={() => onPass(score)}
              data-testid="lesson-complete"
            >
              Concluir aula
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw className="size-4" />}
            onClick={() => setAnswers(lesson.quiz.map(() => null))}
          >
            Refazer
          </Button>
        </div>
      )}
    </div>
  );
}

function LessonView({
  lesson,
  progress,
  onBack,
  onOpen,
}: {
  lesson: (typeof ALL_LESSONS)[number];
  progress: CourseProgress;
  onBack: () => void;
  onOpen: (id: string) => void;
}) {
  const setProgress = useSetLessonProgress();
  const toast = useToast();
  const idx = ALL_LESSONS.findIndex((l) => l.id === lesson.id);
  const prev = ALL_LESSONS[idx - 1];
  const next = ALL_LESSONS[idx + 1];
  const done = !!progress[lesson.id];

  const complete = async (score: number) => {
    try {
      await setProgress.mutateAsync({
        lessonId: lesson.id,
        completed: true,
        score,
      });
      toast.success(
        "Aula concluída",
        next ? `Próxima: ${next.title}` : "Você terminou o curso!",
      );
    } catch {
      toast.error("Não foi possível salvar o progresso");
    }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_320px]" data-testid="lesson">
      <Panel>
        <button
          type="button"
          onClick={onBack}
          className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted hover:text-fg"
        >
          <ArrowLeft className="size-3.5" /> Todos os módulos
        </button>
        <p className="label-caps">{lesson.moduleTitle}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h2 className="text-2xl font-semibold tracking-tight text-fg">
            {lesson.title}
          </h2>
          {done && <Badge tone="pos">Concluída</Badge>}
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-subtle">
          <Clock className="size-3.5" /> {lesson.minutes} min de leitura · aula{" "}
          {idx + 1} de {ALL_LESSONS.length}
        </p>
        <div className="mt-6">
          <Blocks blocks={lesson.body} />
        </div>

        <div className="mt-8 border-t border-line pt-5">
          <p className="label-caps mb-3">Teste rápido</p>
          <Quiz key={lesson.id} lesson={lesson} done={done} onPass={complete} />
        </div>

        <div className="mt-6 flex flex-wrap justify-between gap-2">
          {prev ? (
            <Button
              variant="ghost"
              icon={<ArrowLeft className="size-4" />}
              onClick={() => onOpen(prev.id)}
            >
              {prev.title}
            </Button>
          ) : (
            <span />
          )}
          {next && (
            <Button
              variant="secondary"
              onClick={() => onOpen(next.id)}
              data-testid="lesson-next"
            >
              {next.title} <ArrowRight className="size-4" />
            </Button>
          )}
        </div>
      </Panel>

      <div className="grid content-start gap-4">
        <Panel
          title="Pratique no painel"
          subtitle="Aplique a aula nos seus próprios dados"
        >
          <ul className="space-y-2">
            {lesson.practice.map((p) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  className="group flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2.5 text-sm text-fg transition-colors hover:border-line-strong hover:bg-white/[0.03]"
                >
                  {p.label}
                  <ArrowRight className="size-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        {done && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setProgress.mutate({
                lessonId: lesson.id,
                completed: false,
                score: null,
              })
            }
          >
            Marcar como não concluída
          </Button>
        )}
      </div>
    </div>
  );
}

function CourseContent() {
  const progressQ = useCourseProgress();
  const progress = useMemo(() => progressQ.data ?? {}, [progressQ.data]);
  // Rendered only on the client (behind DataGate), so the hash can open a lesson.
  const [open, setOpen] = useState<string | null>(() => {
    const h = window.location.hash.slice(1);
    return ALL_LESSONS.some((l) => l.id === h) ? h : null;
  });
  const go = (id: string | null) => {
    setOpen(id);
    window.history.replaceState(
      null,
      "",
      id ? `#${id}` : window.location.pathname,
    );
    window.scrollTo({
      top: 0,
      behavior: shouldReduceMotion() ? "auto" : "smooth",
    });
  };

  const total = ALL_LESSONS.length;
  const completed = ALL_LESSONS.filter((l) => progress[l.id]).length;
  const next = nextLesson(progress);
  const lesson = open ? ALL_LESSONS.find((l) => l.id === open) : undefined;

  return (
    <>
      <PageHeader
        title="Curso de trading"
        description="Do zero à rotina de um trader disciplinado, em aulas curtas. Cada aula termina com um teste e um exercício dentro do próprio painel."
      />
      <AnimatePresence mode="wait" initial={false}>
        {lesson ? (
          <motion.div
            key={lesson.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <LessonView
              lesson={lesson}
              progress={progress}
              onBack={() => go(null)}
              onOpen={go}
            />
          </motion.div>
        ) : (
          <motion.div
            key="index"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="grid gap-4"
          >
            <section
              className="glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
              data-testid="course-progress"
            >
              <div className="flex items-center gap-4">
                <span className="grid size-12 place-items-center rounded-xl border border-pos/30 bg-pos/10 text-pos">
                  {completed === total ? (
                    <Trophy className="size-5" />
                  ) : (
                    <BookOpenCheck className="size-5" />
                  )}
                </span>
                <div>
                  <p className="text-sm text-muted">Seu progresso</p>
                  <p className="num text-xl font-semibold text-fg">
                    {completed} de {total} aulas
                  </p>
                </div>
              </div>
              <div className="min-w-[200px] flex-1">
                <ProgressBar value={total ? (completed / total) * 100 : 0} />
              </div>
              {next ? (
                <Button
                  variant="primary"
                  icon={<PlayCircle className="size-4" />}
                  onClick={() => go(next.id)}
                  data-testid="course-continue"
                >
                  {completed ? "Continuar" : "Começar"}: {next.title}
                </Button>
              ) : (
                <Badge tone="pos">Curso concluído</Badge>
              )}
            </section>

            <div className="grid gap-4 lg:grid-cols-2">
              {COURSE.map((m, mi) => {
                const doneInModule = m.lessons.filter(
                  (l) => progress[l.id],
                ).length;
                return (
                  <Panel
                    key={m.id}
                    title={`${mi + 1}. ${m.title}`}
                    subtitle={m.description}
                    actions={
                      <Badge
                        tone={
                          doneInModule === m.lessons.length ? "pos" : "neutral"
                        }
                      >{`${doneInModule}/${m.lessons.length}`}</Badge>
                    }
                  >
                    <ol className="space-y-1">
                      {m.lessons.map((l) => {
                        const done = !!progress[l.id];
                        return (
                          <li key={l.id}>
                            <button
                              type="button"
                              onClick={() => go(l.id)}
                              className="focus-ring group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.04]"
                              data-testid={`lesson-${l.id}`}
                            >
                              <span
                                className={cn(
                                  "grid size-6 shrink-0 place-items-center rounded-full border text-[11px]",
                                  done
                                    ? "border-pos/40 bg-pos/15 text-pos"
                                    : "border-line text-subtle",
                                )}
                              >
                                {done ? (
                                  <Check className="size-3.5" />
                                ) : (
                                  <PlayCircle className="size-3.5" />
                                )}
                              </span>
                              <span className="flex-1 text-sm text-fg">
                                {l.title}
                              </span>
                              <span className="text-[11px] text-subtle">
                                {l.minutes} min
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </Panel>
                );
              })}
            </div>
            <p className="text-center text-[11px] text-subtle">
              Conteúdo educativo. Não é recomendação de investimento nem
              promessa de resultado.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function CourseView() {
  return (
    <DataGate>
      <CourseContent />
    </DataGate>
  );
}
