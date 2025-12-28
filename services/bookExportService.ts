
import { Story } from '../types';
import { drawBookPage, drawSocialSlide, CANVAS_SIZE } from '../utils/canvasRenderer';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';

// Helper to load image if exists, otherwise null
const loadOrGenerateImage = async (
    story: Story, 
    pageIndex: number, 
    styleModifier: string
): Promise<HTMLImageElement | null> => {
    const page = story.pages[pageIndex];
    const base64Data = page.imageData;

    if (!base64Data) {
        // Image generation is disabled. Return null.
        return null;
    }

    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = `data:image/png;base64,${base64Data}`;
    });
};

export const exportStoryToZip = async (
    story: Story,
    onProgress: (percent: number) => void
): Promise<Blob> => {
    const zip = new JSZip();
    // We keep style modifier just in case, though mostly unused now
    const styleModifier = ""; 
    
    // PDF Setup (A4-ish but 3:4 ratio)
    const pdf = new jsPDF({
        orientation: 'p',
        unit: 'pt',
        format: [600, 800]
    });

    const slideFolder = zip.folder("social_slides");
    
    // Canvas for rendering
    const slideCanvas = document.createElement('canvas');
    slideCanvas.width = CANVAS_SIZE;
    slideCanvas.height = CANVAS_SIZE;
    const slideCtx = slideCanvas.getContext('2d');

    const bookCanvas = document.createElement('canvas');
    bookCanvas.width = 1200;
    bookCanvas.height = 1600;
    const bookCtx = bookCanvas.getContext('2d');

    if (!slideCtx || !bookCtx) throw new Error("Canvas context failed");

    const total = story.pages.length;

    for (let i = 0; i < total; i++) {
        const page = story.pages[i];
        
        // 1. Load Image (Will be null now as generation is disabled)
        const img = await loadOrGenerateImage(story, i, styleModifier);
        
        // Even without an image, we can try to render the text part if the renderer supports null img?
        // The draw functions assume an image usually, but let's try.
        if (!img) {
            // If strictly no image generation, the export might be empty or just text.
            // For now, we continue, but this feature is largely effectively disabled.
            continue; 
        }

        // 2. Generate Social Slide (1:1)
        drawSocialSlide(slideCtx, page, img);
        
        // Convert to blob and add to zip
        const slideBlob = await new Promise<Blob | null>(resolve => slideCanvas.toBlob(resolve, 'image/jpeg', 0.9));
        if (slideBlob) {
            slideFolder?.file(`slide_${i + 1}.jpg`, slideBlob);
        }

        // 3. Generate Book Page (3:4)
        drawBookPage(bookCtx, page, img, i + 1, false, story.title);
        const bookDataUrl = bookCanvas.toDataURL('image/jpeg', 0.85);

        // Add to PDF
        if (i > 0) pdf.addPage();
        pdf.addImage(bookDataUrl, 'JPEG', 0, 0, 600, 800);

        onProgress(((i + 1) / total) * 100);
    }

    // Add PDF to Zip
    const pdfBlob = pdf.output('blob');
    zip.file(`${story.title.replace(/[^a-z0-9]/gi, '_')}.pdf`, pdfBlob);

    // Generate Final Zip
    const content = await zip.generateAsync({ type: "blob" });
    return content;
};
