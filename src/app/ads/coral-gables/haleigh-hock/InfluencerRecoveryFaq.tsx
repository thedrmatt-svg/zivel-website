"use client";

import { useState } from "react";
import ContactText from "@/components/ui/ContactText";
import styles from "./campaign.module.css";

const QUESTIONS = [
  {
    question: "What recovery services are available at Zivel Coral Gables?",
    answer:
      "The studio offers cryotherapy, red light therapy, infrared sauna, compression therapy, dry float therapy, Cryo Soothe, CryoLift Facial, and Cryo Slimming. A team member can help you choose based on your training and wellness goals.",
  },
  {
    question: "How often should I come in for recovery?",
    answer:
      "Come in as often as fits your schedule and training intensity. Many members start with 2–3 visits per week around strength days, Pilates, or long runs and adjust from there. The Coral Gables team can help you build a weekly rhythm that works for you.",
  },
  {
    question: "Which services pair best with lifting, Pilates, or distance running?",
    answer:
      "Compression therapy and cryotherapy are popular after heavy leg days or long runs, while infrared sauna, red light therapy, and dry float are favorites for full-body recovery and unwinding between workouts.",
  },
  {
    question: "Do I need to know which service I want before visiting?",
    answer:
      "Not at all. Choose “I'm not sure yet” on the request form and the Coral Gables team can walk you through the options and help you decide what feels right for your first visit.",
  },
  {
    question: "Can recovery services replace rest or medical care?",
    answer:
      "No. Recovery services are intended to complement smart training, rest, and guidance from a qualified health professional. They are not medical treatment, and individual experiences vary.",
  },
  {
    question: "Where is Zivel Coral Gables located?",
    answer:
      "The studio is at 348 Minorca Ave, Coral Gables, FL 33134. Call (786) 527-0842 with questions or use the booking link after submitting your request.",
  },
];

export default function InfluencerRecoveryFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className={styles.faqSection} aria-labelledby="faq-heading">
      <div className={styles.wrap}>
        <div className={styles.faqIntro}>
          <div>
            <p className={styles.kicker}>Good questions, straight answers</p>
            <h2 id="faq-heading" className={styles.sectionTitle}>
              Recover with <span>clarity.</span>
            </h2>
          </div>
          <p className={styles.lede}>
            Practical details for building recovery into your weekly routine in Coral Gables.
          </p>
        </div>
        <div className={styles.faqList}>
          {QUESTIONS.map((item, index) => {
            const isOpen = openIndex === index;
            const answerId = `haleigh-faq-answer-${index}`;
            return (
              <article className={styles.faqItem} key={item.question}>
                <h3>
                  <button
                    className={styles.faqTrigger}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                  >
                    {item.question}
                    <span className={styles.faqPlus} aria-hidden="true">{isOpen ? "−" : "+"}</span>
                  </button>
                </h3>
                <div className={styles.faqPanel} id={answerId} hidden={!isOpen}>
                  <p><ContactText>{item.answer}</ContactText></p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
