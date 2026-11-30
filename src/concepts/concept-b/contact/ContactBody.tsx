"use client";

import { useEffect, useState } from "react";
import { DEFAULT_ENQUIRY, forms, type EnquiryType } from "@/lib/contact/forms";
import { EnquiryTypeSelector } from "./EnquiryTypeSelector";
import { ContactForm } from "./ContactForm";
import { ContactInformation } from "./ContactInformation";
import { Photo } from "../components/Photo";
import { media } from "@/content/media";

/**
 * Selector, the chosen form and the contact details. Both forms stay mounted so their values survive switching.
 * `?type=samples` opens the sample request directly; the address follows the selection so it can be shared.
 */
export function ContactBody() {
  const [type, setType] = useState<EnquiryType>(DEFAULT_ENQUIRY);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("type") === "samples") setType("samples");
  }, []);

  function choose(t: EnquiryType) {
    setType(t);
    const url = new URL(window.location.href);
    if (t === DEFAULT_ENQUIRY) url.searchParams.delete("type");
    else url.searchParams.set("type", t);
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
      <div className="grid min-w-0 gap-8">
        <EnquiryTypeSelector value={type} onChange={choose} />
        <div className="min-w-0">
          <ContactForm def={forms.general} hidden={type !== "general"} />
          <ContactForm
            def={forms.samples}
            hidden={type !== "samples"}
            aside={
              <div className="relative aspect-[16/6] overflow-hidden rounded-lg bg-surface-sunken" aria-hidden="true">
                <Photo asset={media.ribbonSample} sizes="(min-width: 1024px) 640px, 100vw" position="50% 55%" />
              </div>
            }
          />
        </div>
      </div>
      <ContactInformation />
    </div>
  );
}
