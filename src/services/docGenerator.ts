import { 
  Document, 
  Packer, 
  Paragraph, 
  TextRun, 
  HeadingLevel, 
  AlignmentType, 
  Header, 
  Footer, 
  PageNumber, 
  NumberFormat,
  TableOfContents
} from 'docx';
import { saveAs } from 'file-saver';
import { ThesisStructure } from './gemini';

export async function generateFormattedDoc(structure: ThesisStructure) {
  const doc = new Document({
    sections: [
      {
        properties: {},
        headers: {
          default: new Header({
            children: [new Paragraph({ text: structure.title, alignment: AlignmentType.CENTER })],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun("第 "),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                  }),
                  new TextRun(" 页"),
                ],
              }),
            ],
          }),
        },
        children: [
          // Title Page
          new Paragraph({
            text: structure.title,
            heading: HeadingLevel.TITLE,
            alignment: AlignmentType.CENTER,
            spacing: { before: 2400, after: 1200 },
          }),
          new Paragraph({
            text: structure.author,
            alignment: AlignmentType.CENTER,
            spacing: { after: 2400 },
          }),

          // Abstract
          new Paragraph({ text: "摘要", heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }),
          new Paragraph({ text: structure.abstract, spacing: { before: 200, after: 200 } }),
          new Paragraph({
            children: [
              new TextRun({ text: "关键词：", bold: true }),
              new TextRun(structure.keywords.join("；")),
            ],
          }),

          // TOC
          new Paragraph({ text: "目录", heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, pageBreakBefore: true }),
          new TableOfContents("Table of Contents", {
            hyperlink: true,
            headingStyleRange: "1-3",
          }),

          // Main Content
          ...structure.sections.flatMap(section => [
            new Paragraph({
              text: section.title,
              heading: section.level === 1 ? HeadingLevel.HEADING_1 : section.level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3,
              pageBreakBefore: section.level === 1,
            }),
            new Paragraph({ text: section.content }),
          ]),

          // References
          new Paragraph({ text: "参考文献", heading: HeadingLevel.HEADING_1, pageBreakBefore: true }),
          ...structure.references.map((ref, index) => 
            new Paragraph({ text: `[${index + 1}] ${ref}`, spacing: { before: 100 } })
          ),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `${structure.title}_已排版.docx`);
}
