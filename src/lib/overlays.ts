export interface OverlayRect {
  index: number; // 1-based step number
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Parse the rendered Mermaid SVG to find message label positions.
 * Mermaid autonumbers messages and renders them as <text> elements
 * containing the step number. We find these numbered labels and
 * compute overlay rectangles from their bounding boxes.
 */
export function extractOverlayPositions(
  svgContainer: HTMLElement
): OverlayRect[] {
  const svg = svgContainer.querySelector("svg");
  if (!svg) return [];

  const svgRect = svg.getBoundingClientRect();
  const containerRect = svgContainer.getBoundingClientRect();

  // Offset of SVG within the container
  const offsetX = svgRect.left - containerRect.left;
  const offsetY = svgRect.top - containerRect.top;

  const results: OverlayRect[] = [];

  // Mermaid renders message labels as <text> elements.
  // With autonumber, each message gets a small circled number.
  // The message labels sit on the arrows between participants.
  //
  // Strategy: find <text> elements that contain message labels.
  // Mermaid wraps message text in <text class="messageText"> elements.
  // The autonumber circles are in <text class="sequenceNumber"> elements.
  //
  // We pair each sequenceNumber with its corresponding messageText
  // by proximity. The number appears just before the label on the same arrow.

  const numberElements = svg.querySelectorAll("text.sequenceNumber");

  numberElements.forEach((numEl) => {
    const numText = numEl.textContent?.trim();
    if (!numText) return;
    const index = parseInt(numText, 10);
    if (isNaN(index)) return;

    // Find the closest messageText sibling or the arrow line.
    // The number and label are near each other. We'll use the
    // number element's parent <g> to find the message text.
    const parentG = numEl.closest("g");
    if (!parentG) return;

    // Look for the messageText in the same group or a nearby group.
    // Mermaid typically puts the label text as a sibling.
    const msgText = parentG.querySelector("text.messageText");

    if (msgText) {
      // Use the message text bounding box for the overlay
      const bbox = msgText.getBoundingClientRect();
      results.push({
        index,
        x: bbox.left - containerRect.left,
        y: bbox.top - containerRect.top - 4,
        width: bbox.width + 8,
        height: bbox.height + 8,
      });
    } else {
      // Fallback: use the number element's position and extend it
      const bbox = numEl.getBoundingClientRect();
      results.push({
        index,
        x: bbox.left - containerRect.left - 20,
        y: bbox.top - containerRect.top - 4,
        width: Math.max(bbox.width + 200, 100),
        height: bbox.height + 12,
      });
    }
  });

  // If no sequenceNumber elements found, try alternative: find message
  // text elements directly by their class and assign indices sequentially.
  if (results.length === 0) {
    const msgTexts = svg.querySelectorAll("text.messageText");
    let idx = 0;
    msgTexts.forEach((el) => {
      idx++;
      const bbox = el.getBoundingClientRect();
      results.push({
        index: idx,
        x: bbox.left - containerRect.left,
        y: bbox.top - containerRect.top - 4,
        width: bbox.width + 8,
        height: bbox.height + 8,
      });
    });
  }

  return results;
}
