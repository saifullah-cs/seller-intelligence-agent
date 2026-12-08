
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("General inquiry");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || !email.trim() || !message.trim()) {
      setStatus("Please complete all required fields.");
      return;
    }

    setStatus(
      "Your form is valid, but message delivery is not configured yet. Your message has not been sent."
    );
  }

  const fieldClass =
    "mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  return (
    <main className="flex-1">
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-300">
            Get in touch
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Contact the SellerIntel team.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
            Have a question, found an issue, or want to suggest a feature?
            Use the form to prepare your message.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:py-16">
        <aside>
          <h2 className="text-2xl font-bold text-slate-950">
            How can we help?
          </h2>
          <p className="mt-4 text-sm leading-7 text-slate-600">
            SellerIntel is being developed to make Etsy marketplace research
            more organized and accessible. You can use this page to prepare a
            general inquiry, report a problem, or share feedback.
          </p>

          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="font-semibold text-slate-950">
              Before contacting us
            </h3>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
              <li>• Describe the issue and the steps that caused it.</li>
              <li>• Do not include passwords or API keys.</li>
              <li>• Avoid sharing confidential account information.</li>
            </ul>
          </div>

          <Link
            href="/faqs"
            className="mt-6 inline-flex text-sm font-semibold text-indigo-700 hover:text-indigo-900"
          >
            Browse frequently asked questions →
          </Link>
        </aside>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-2xl font-bold text-slate-950">
            Send an inquiry
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Fields marked with * are required.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label htmlFor="contact-name" className="text-sm font-semibold text-slate-800">
                Full name *
              </label>
              <input
                id="contact-name"
                name="name"
                autoComplete="name"
                required
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter your name"
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="text-sm font-semibold text-slate-800">
                Email address *
              </label>
              <input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="contact-subject" className="text-sm font-semibold text-slate-800">
                Subject
              </label>
              <select
                id="contact-subject"
                name="subject"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                className={fieldClass}
              >
                <option>General inquiry</option>
                <option>Technical issue</option>
                <option>Feature suggestion</option>
                <option>Data accuracy question</option>
                <option>Other</option>
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="text-sm font-semibold text-slate-800">
                Message *
              </label>
              <textarea
                id="contact-message"
                name="message"
                required
                minLength={10}
                maxLength={5000}
                rows={6}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Describe your question or issue..."
                className={fieldClass}
              />
              <p className="mt-2 text-xs text-slate-500">
                {message.length}/5000 characters
              </p>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Validate message
            </button>

            {status && (
              <p
                role="status"
                className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
              >
                {status}
              </p>
            )}

            <p className="text-xs leading-5 text-slate-500">
              This form currently validates your input locally. It does not
              transmit or store your message.
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}
