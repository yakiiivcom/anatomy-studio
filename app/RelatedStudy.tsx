import { ChevronRight } from "lucide-react";
import { useI18n, useLanguage } from "./i18n/index";
import { PRACTICALS, type Practical } from "./practicals";
import { relatedStudy } from "./related-study";
import type { Sex } from "./anatomy";

export default function RelatedStudy({
  sex,
  ids,
  open,
  quiz,
}: {
  sex: Sex;
  ids: string[];
  quiz: (lesson: Practical) => void;
  open: (lesson: Practical, step: number) => void;
}) {
  useLanguage();
  const __ = useI18n();
  const links = relatedStudy(PRACTICALS, sex, ids);
  if (!links.length) return null;
  const target = links.find(({ lesson }) =>
    lesson.questions.some(q => q.correctIds?.some(id => ids.includes(id)))
  )?.lesson;
  return (
    <section className="related-study" aria-label={__("Related labs")}>
      <h3>{__("Study in a lab")}</h3>
      {links.map(({ lesson, index }) => (
        <button key={lesson.id} type="button" onClick={() => open(lesson, index)}>
          <img src={"./plates/" + lesson.id + ".png"} alt="" loading="lazy" />
          <span>
            <small>
              {__("{title} · Step {step}", { title: __(lesson.title), step: index + 1 })}
            </small>
            {__(lesson.steps[index].title)}
          </span>
          <ChevronRight aria-hidden="true" />
        </button>
      ))}
      {target && (
        <button type="button" className="lab-quiz" onClick={() => quiz(target)}>
          {__("Scored quiz · {title}", { title: __(target.title) })}
        </button>
      )}
    </section>
  );
}
