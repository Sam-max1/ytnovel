/**
 * ytnovel — PDF Generator
 *
 * Builds KDP-ready PDF manuscripts using @react-pdf/renderer.
 * Output conforms to Amazon KDP interior formatting guidelines:
 *   - Trim size: 6" × 9" (standard trade paperback)
 *   - Margins: 0.75" all sides (gutter increases auto-adjust is handled by KDP)
 *   - Body font: Georgia 11pt (serif for readability in print)
 *   - Heading font: Inter Bold
 *   - Chapter page breaks enforced
 *   - Running headers and page numbers
 */

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  pdf,
} from "@react-pdf/renderer";
import React from "react";
import type { Manuscript } from "@/types";
import { WORDS_PER_PAGE } from "@/lib/config";
import { estimatePages } from "@/lib/utils";

// ============================================================================
// Font Registration
// ============================================================================

// Note: In production, host fonts in Supabase Storage or a CDN.
// For development, @react-pdf/renderer includes Helvetica by default.
// Georgia is used as the system serif font (always available in PDF).
Font.register({
  family: "Georgia",
  fonts: [
    {
      src: "https://fonts.gstatic.com/s/sourceserifpro/v15/neIQzD-0qpwxpaWvjeD0X88SAOeasfcZ.ttf",
      fontWeight: "normal",
    },
    {
      src: "https://fonts.gstatic.com/s/sourceserifpro/v15/neIXzD-0qpwxpaWvjeD0X88SAOeasd0.ttf",
      fontWeight: "bold",
    },
    {
      src: "https://fonts.gstatic.com/s/sourceserifpro/v15/neIVzD-0qpwxpaWvjeD0X88SAOeasd8.ttf",
      fontWeight: "normal",
      fontStyle: "italic",
    },
  ],
});

// ============================================================================
// StyleSheet — KDP Interior Formatting
// ============================================================================

const styles = StyleSheet.create({
  // Page: 6" × 9" trade paperback
  page: {
    fontFamily: "Georgia",
    fontSize: 11,
    lineHeight: 1.6,
    color: "#1a1a1a",
    paddingTop: 54,    // 0.75"
    paddingBottom: 54,
    paddingLeft: 54,
    paddingRight: 54,
    backgroundColor: "#ffffff",
  },

  // Title page
  titlePage: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
  },
  titleText: {
    fontSize: 28,
    fontWeight: "bold",
    fontFamily: "Georgia",
    textAlign: "center",
    marginBottom: 16,
    color: "#0a0a0a",
  },
  subtitleText: {
    fontSize: 16,
    fontFamily: "Georgia",
    fontStyle: "italic",
    textAlign: "center",
    marginBottom: 32,
    color: "#444444",
  },
  authorText: {
    fontSize: 14,
    fontFamily: "Georgia",
    textAlign: "center",
    color: "#222222",
    marginTop: 24,
  },
  divider: {
    width: 48,
    height: 1,
    backgroundColor: "#888888",
    marginVertical: 24,
  },

  // Chapter page
  chapterPage: {
    paddingTop: 72,
  },
  chapterNumber: {
    fontSize: 10,
    fontFamily: "Georgia",
    letterSpacing: 3,
    textTransform: "uppercase",
    color: "#888888",
    textAlign: "center",
    marginBottom: 12,
  },
  chapterTitle: {
    fontSize: 22,
    fontWeight: "bold",
    fontFamily: "Georgia",
    textAlign: "center",
    marginBottom: 36,
    color: "#0a0a0a",
    lineHeight: 1.3,
  },

  // Body text
  paragraph: {
    marginBottom: 12,
    textAlign: "justify",
    fontSize: 11,
    lineHeight: 1.7,
    color: "#1a1a1a",
  },
  firstParagraph: {
    marginBottom: 12,
    textAlign: "justify",
    fontSize: 11,
    lineHeight: 1.7,
    color: "#1a1a1a",
    textIndent: 0, // No indent on first paragraph after chapter title
  },

  // Running header
  header: {
    position: "absolute",
    top: 20,
    left: 54,
    right: 54,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerText: {
    fontSize: 8,
    color: "#888888",
    fontFamily: "Georgia",
    fontStyle: "italic",
    letterSpacing: 0.5,
  },

  // Page number footer
  footer: {
    position: "absolute",
    bottom: 24,
    left: 54,
    right: 54,
    flexDirection: "row",
    justifyContent: "center",
  },
  pageNumber: {
    fontSize: 9,
    color: "#666666",
    fontFamily: "Georgia",
  },

  // Table of Contents
  tocTitle: {
    fontSize: 18,
    fontWeight: "bold",
    fontFamily: "Georgia",
    textAlign: "center",
    marginBottom: 32,
    color: "#0a0a0a",
  },
  tocEntry: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
    fontSize: 11,
    color: "#222222",
  },
  tocChapterTitle: {
    flex: 1,
    fontFamily: "Georgia",
  },
  tocPageNum: {
    fontFamily: "Georgia",
    color: "#666666",
  },
  tocDots: {
    flex: 1,
    borderBottom: "1px dotted #cccccc",
    marginHorizontal: 8,
    marginBottom: 2,
  },
});

// ============================================================================
// React PDF Components
// ============================================================================

/** Running page header component */
const PageHeader = ({ bookTitle }: { bookTitle: string }) => (
  <View style={styles.header} fixed>
    <Text style={styles.headerText}>{bookTitle.toUpperCase()}</Text>
    <Text style={styles.headerText}>ytnovel</Text>
  </View>
);

/** Page number footer component */
const PageFooter = () => (
  <View style={styles.footer} fixed>
    <Text
      style={styles.pageNumber}
      render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
    />
  </View>
);

/** Title page */
const TitlePage = ({
  title,
  subtitle,
  author,
}: {
  title: string;
  subtitle: string;
  author: string;
}) => (
  <Page size={[432, 648]} style={styles.page}>
    <View style={styles.titlePage}>
      <Text style={styles.titleText}>{title}</Text>
      <View style={styles.divider} />
      <Text style={styles.subtitleText}>{subtitle}</Text>
      <Text style={styles.authorText}>{author}</Text>
    </View>
  </Page>
);

/** Table of contents page */
const TableOfContents = ({
  chapters,
  bookTitle,
}: {
  chapters: { index: number; title: string }[];
  bookTitle: string;
}) => (
  <Page size={[432, 648]} style={styles.page}>
    <PageHeader bookTitle={bookTitle} />
    <Text style={styles.tocTitle}>Contents</Text>
    {chapters.map((ch) => (
      <View key={ch.index} style={styles.tocEntry}>
        <Text style={styles.tocChapterTitle}>
          Chapter {ch.index + 1}: {ch.title}
        </Text>
        <View style={styles.tocDots} />
        <Text style={styles.tocPageNum}>—</Text>
      </View>
    ))}
    <PageFooter />
  </Page>
);

/** Single chapter page */
const ChapterPage = ({
  chapter,
  bookTitle,
}: {
  chapter: { index: number; title: string; content: string };
  bookTitle: string;
}) => {
  // Split content into paragraphs
  const paragraphs = chapter.content
    .split(/\n\n+/)
    .filter((p) => p.trim().length > 0);

  return (
    <Page size={[432, 648]} style={[styles.page, styles.chapterPage]} break>
      <PageHeader bookTitle={bookTitle} />
      <Text style={styles.chapterNumber}>
        Chapter {chapter.index + 1}
      </Text>
      <Text style={styles.chapterTitle}>{chapter.title}</Text>
      {paragraphs.map((paragraph, idx) => (
        <Text
          key={idx}
          style={idx === 0 ? styles.firstParagraph : styles.paragraph}
        >
          {paragraph.trim()}
        </Text>
      ))}
      <PageFooter />
    </Page>
  );
};

/** Full manuscript document */
const ManuscriptDocument = ({ manuscript }: { manuscript: Manuscript }) => (
  <Document
    title={manuscript.title}
    author={manuscript.author}
    subject={manuscript.subtitle}
    creator="ytnovel — AI Publishing Platform"
    producer="ytnovel"
    keywords="ytnovel, KDP, book, educational"
  >
    <TitlePage
      title={manuscript.title}
      subtitle={manuscript.subtitle}
      author={manuscript.author}
    />
    <TableOfContents
      chapters={manuscript.chapters}
      bookTitle={manuscript.title}
    />
    {manuscript.introduction && (
      <Page size={[432, 648]} style={[styles.page, styles.chapterPage]} break>
        <PageHeader bookTitle={manuscript.title} />
        <Text style={styles.chapterTitle}>Introduction</Text>
        {manuscript.introduction
          .split(/\n\n+/)
          .filter((p) => p.trim().length > 0)
          .map((p, idx) => (
            <Text key={idx} style={styles.paragraph}>
              {p.trim()}
            </Text>
          ))}
        <PageFooter />
      </Page>
    )}
    {manuscript.chapters.map((chapter) => (
      <ChapterPage
        key={chapter.index}
        chapter={chapter}
        bookTitle={manuscript.title}
      />
    ))}
    {manuscript.conclusion && (
      <Page size={[432, 648]} style={[styles.page, styles.chapterPage]} break>
        <PageHeader bookTitle={manuscript.title} />
        <Text style={styles.chapterTitle}>Conclusion</Text>
        {manuscript.conclusion
          .split(/\n\n+/)
          .filter((p) => p.trim().length > 0)
          .map((p, idx) => (
            <Text key={idx} style={styles.paragraph}>
              {p.trim()}
            </Text>
          ))}
        <PageFooter />
      </Page>
    )}
  </Document>
);

// ============================================================================
// Generator Function
// ============================================================================

/**
 * Generate a KDP-ready PDF from a Manuscript object.
 *
 * @param manuscript - Fully compiled manuscript with chapters
 * @returns PDF as a Uint8Array Buffer
 */
export async function generateManuscriptPDF(
  manuscript: Manuscript
): Promise<Buffer> {
  const element = React.createElement(ManuscriptDocument, { manuscript });
  const pdfInstance = pdf(element);
  const blob = await pdfInstance.toBlob();
  const arrayBuffer = await blob.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Calculate estimated page count for UI display.
 */
export function estimateManuscriptPages(manuscript: Manuscript): number {
  // Add ~3 pages for title, TOC, and front matter
  const contentPages = estimatePages(manuscript.total_word_count, WORDS_PER_PAGE);
  return contentPages + 3;
}
