import { askQuestionAction, answerQuestionAction } from "@/app/actions/rfq";
import { Button, Card, CardBody, CardHeader, CardTitle, Input, Textarea } from "@/components/ui";
import { formatDateTime } from "@/lib/format";

type Question = {
  id: string;
  question: string;
  answer: string | null;
  answeredAt: Date | null;
  createdAt: Date;
  askedBy: string;
};

/**
 * Preguntas y respuestas. En licitaciones las respuestas son publicas para
 * todos los participantes: evita que un taller reciba informacion que los
 * demas no tienen y sostiene la equidad del proceso.
 */
export function QuestionBox({
  folio,
  isOwner,
  canAsk,
  questionsOpen,
  questions,
}: {
  folio: string;
  isOwner: boolean;
  canAsk: boolean;
  questionsOpen: boolean;
  questions: Question[];
}) {
  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>Preguntas y aclaraciones ({questions.length})</CardTitle>
        <span className="text-xs text-steel-500">
          Las respuestas son visibles para todos los participantes
        </span>
      </CardHeader>
      <CardBody className="space-y-5">
        {canAsk && questionsOpen && (
          <form action={askQuestionAction} className="flex gap-2">
            <input type="hidden" name="folio" value={folio} />
            <Input
              name="question"
              placeholder="¿Qué necesitas aclarar antes de cotizar?"
              minLength={5}
              required
            />
            <Button type="submit" variant="outline">
              Preguntar
            </Button>
          </form>
        )}
        {canAsk && !questionsOpen && (
          <p className="rounded border border-steel-200 bg-steel-50 px-3 py-2 text-sm text-steel-600">
            La ventana de preguntas ya cerró.
          </p>
        )}

        {questions.length === 0 ? (
          <p className="text-sm text-steel-500">Todavía no hay preguntas.</p>
        ) : (
          <ul className="space-y-4">
            {questions.map((q) => (
              <li key={q.id} className="border-l-2 border-steel-200 pl-4">
                <p className="text-sm font-medium text-steel-900">{q.question}</p>
                <p className="mt-0.5 text-xs text-steel-500">
                  {q.askedBy} · {formatDateTime(q.createdAt)}
                </p>
                {q.answer ? (
                  <div className="mt-2 rounded bg-steel-50 p-3">
                    <p className="text-sm text-steel-700">{q.answer}</p>
                    <p className="mt-1 text-xs text-steel-500">
                      Respondido {formatDateTime(q.answeredAt)}
                    </p>
                  </div>
                ) : isOwner ? (
                  <form action={answerQuestionAction} className="mt-2 space-y-2">
                    <input type="hidden" name="questionId" value={q.id} />
                    <Textarea name="answer" rows={2} placeholder="Tu respuesta…" required />
                    <Button type="submit" size="sm" variant="outline">
                      Responder a todos
                    </Button>
                  </form>
                ) : (
                  <p className="mt-1 text-xs italic text-steel-400">Pendiente de respuesta</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
