import { useEditor, EditorContent } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { NodeSelection } from '@tiptap/pm/state';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { Button } from '@/components/ui/button';
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Heading3,
  Link as LinkIcon,
  Image as ImageIcon,
  Undo,
  Redo,
  ExternalLink,
  Pencil,
  Unlink,
  Trash2,
  Upload,
  Maximize2,
  Code2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

interface RichTextEditorProps {
  content: string;
  onChange: (content: string) => void;
  onImageUpload?: (insertImage: (url: string, alt?: string) => void) => void;
  // Slug of the post being edited. When a prepared rewrite body ships
  // with the site for this exact slug, the HTML panel offers a one-click
  // load instead of a manual paste.
  postSlug?: string;
}

// Prepared rewrite bodies shipped in public/rewrites/<slug>.html.
// Expected image counts guard against loading a truncated/wrong file.
const PREPARED_REWRITES: Record<string, number> = {
  'organic-modern-living-room-ideas': 17,
  'cozy-living-room-ideas': 17,
  'warm-minimalist-bedroom-ideas': 15,
  'entryway-ideas': 15,
  'small-apartment-living-room-ideas': 17,
  'winter-decor-after-christmas-cozy-ideas': 15,
  'interior-design-styles': 12,
  'diy-home-decor-fall': 9,
  'valentine-bedroom-ideas': 15,
  'cozy-bedroom-ideas': 17,
  'small-bedroom-ideas': 17,
  'kitchen-decor-ideas': 17,
  'dining-room-decor-ideas': 17,
  'valentine-table-ideas': 13,
  'burgundy-home-decor': 9,
  'warm-earthy-living-room-ideas': 10,
  'vintage-style-antique-decor-sustainable-home': 8,
  'small-bathroom-decor-ideas': 15,
  'powder-room-ideas': 15,
  'biophilic-decor-spring-indoor-plants': 7,
  'nature-decor-spring-textures-organic-home': 9,
};

const RichTextEditor = ({ content, onChange, onImageUpload, postSlug }: RichTextEditorProps) => {
  const [editingLink, setEditingLink] = useState(false);
  const [linkBarOpen, setLinkBarOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [editingImage, setEditingImage] = useState(false);
  const [resizingImage, setResizingImage] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [imageWidth, setImageWidth] = useState('');
  const [imageHeight, setImageHeight] = useState('');
  const [htmlMode, setHtmlMode] = useState(false);
  const [htmlDraft, setHtmlDraft] = useState('');
  const [htmlNote, setHtmlNote] = useState('');
  const [loadingRewrite, setLoadingRewrite] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
        // StarterKit registers its own Link (openOnClick: true) in TipTap 3.
        // Disable it so the explicit Link below (openOnClick: false) is the
        // only one — duplicate registration made link clicks navigate away.
        link: false,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-accent underline',
        },
      }),
      Image.configure({
        HTMLAttributes: {
          class: 'rounded-lg max-w-full h-auto my-4 cursor-pointer',
        },
        allowBase64: true,
      }).extend({
        addAttributes() {
          return {
            ...this.parent?.(),
            width: { default: null, renderHTML: (attrs) => attrs.width ? { width: attrs.width } : {} },
            height: { default: null, renderHTML: (attrs) => attrs.height ? { height: attrs.height } : {} },
          };
        },
      }),
      Placeholder.configure({
        placeholder: 'Start writing your blog post...',
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-lg max-w-none focus:outline-none min-h-[400px] p-4',
      },
      handleClickOn: (view, pos, node) => {
        if (node.type.name !== 'image') return false;
        const { state, dispatch } = view;
        dispatch(state.tr.setSelection(NodeSelection.create(state.doc, pos)));
        return true;
      },
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  const requestImage = useCallback((applyImage: (url: string, alt?: string) => void) => {
    if (onImageUpload) {
      onImageUpload((url: string, alt?: string) => applyImage(url, alt));
      return;
    }

    const url = window.prompt('Enter image URL:');
    if (!url) return;

    const alt = window.prompt('Enter image alt text (optional):') || '';
    applyImage(url, alt);
  }, [onImageUpload]);

  // Toolbar link button: open an inline URL bar. (window.prompt was used
  // before, but it is suppressed in some embedded browsers, so the button
  // appeared to do nothing.)
  const setLink = useCallback(() => {
    if (!editor) return;
    setLinkUrl(editor.getAttributes('link').href || '');
    setLinkBarOpen(true);
  }, [editor]);

  const handleSaveLinkBar = useCallback(() => {
    if (!editor) return;
    const url = linkUrl.trim();
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else if (editor.state.selection.empty && !editor.isActive('link')) {
      // No text selected: insert the URL itself as linked text.
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'text',
          text: url,
          marks: [{ type: 'link', attrs: { href: url } }],
        })
        .run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
    }
    setLinkBarOpen(false);
    setLinkUrl('');
  }, [editor, linkUrl]);

  const handleRemoveLinkBar = useCallback(() => {
    if (!editor) return;
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setLinkBarOpen(false);
    setLinkUrl('');
  }, [editor]);

  const addImage = useCallback(() => {
    if (!editor) return;

    requestImage((url, alt) => {
      editor.chain().focus().setImage({ src: url, alt: alt || '' }).run();
    });
  }, [editor, requestImage]);

  const handleEditLink = useCallback(() => {
    if (!editor) return;
    const href = editor.getAttributes('link').href || '';
    setLinkUrl(href);
    setEditingLink(true);
  }, [editor]);

  const handleSaveLink = useCallback(() => {
    if (!editor) return;
    if (linkUrl === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: linkUrl }).run();
    }
    setEditingLink(false);
    setLinkUrl('');
  }, [editor, linkUrl]);

  const handleRemoveLink = useCallback(() => {
    if (!editor) return;
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setEditingLink(false);
    setLinkUrl('');
  }, [editor]);

  const handleStartEditImage = useCallback(() => {
    if (!editor) return;
    const attrs = editor.getAttributes('image');
    setImageUrl(attrs.src || '');
    setImageAlt(attrs.alt || '');
    setEditingImage(true);
  }, [editor]);

  const handleSaveImage = useCallback(() => {
    if (!editor) return;
    if (!imageUrl.trim()) return;

    editor.chain().focus().updateAttributes('image', { src: imageUrl.trim(), alt: imageAlt.trim() }).run();
    setEditingImage(false);
  }, [editor, imageUrl, imageAlt]);

  const handleReplaceImage = useCallback(() => {
    if (!editor) return;

    requestImage((url, alt) => {
      const currentAlt = editor.getAttributes('image').alt || '';
      editor
        .chain()
        .focus()
        .updateAttributes('image', { src: url, alt: alt ?? currentAlt })
        .run();
      setEditingImage(false);
    });
  }, [editor, requestImage]);

  const handleStartResizeImage = useCallback(() => {
    if (!editor) return;
    const attrs = editor.getAttributes('image');
    setImageWidth(attrs.width || '');
    setImageHeight(attrs.height || '');
    setResizingImage(true);
  }, [editor]);

  const handleSaveResize = useCallback(() => {
    if (!editor) return;
    const updates: Record<string, string | null> = {};
    updates.width = imageWidth.trim() || null;
    updates.height = imageHeight.trim() || null;
    editor.chain().focus().updateAttributes('image', updates).run();
    setResizingImage(false);
  }, [editor, imageWidth, imageHeight]);

  const handleRemoveImage = useCallback(() => {
    if (!editor) return;
    editor.chain().focus().deleteSelection().run();
    setEditingImage(false);
    setResizingImage(false);
    setImageUrl('');
    setImageAlt('');
  }, [editor]);


  const openHtmlMode = useCallback(() => {
    if (!editor) return;
    setHtmlDraft(editor.getHTML());
    setHtmlNote('');
    setHtmlMode(true);
  }, [editor]);

  // Paste a full prepared body (headings, images, links) in one go.
  // TipTap parses it against the same schema the toolbar uses, so only
  // supported tags survive; the counts below prove nothing was dropped
  // before the post is saved.
  const applyHtmlDraft = useCallback(() => {
    if (!editor) return;
    const pastedImages = (htmlDraft.match(/<img[\s>]/gi) || []).length;
    const pastedHeadings = (htmlDraft.match(/<h[23][\s>]/gi) || []).length;
    editor.commands.setContent(htmlDraft);
    const applied = editor.getHTML();
    const appliedImages = (applied.match(/<img[\s>]/gi) || []).length;
    const appliedHeadings = (applied.match(/<h[23][\s>]/gi) || []).length;
    onChange(applied);
    setHtmlNote(
      `Applied: ${appliedImages}/${pastedImages} images, ${appliedHeadings}/${pastedHeadings} headings kept. ` +
      (appliedImages === pastedImages && appliedHeadings === pastedHeadings
        ? 'Check the preview, then save the post once.'
        : 'Some items were dropped by the editor schema. Do not save yet.')
    );
    if (appliedImages === pastedImages && appliedHeadings === pastedHeadings) {
      setHtmlMode(false);
    }
  }, [editor, htmlDraft, onChange]);

  // Load the prepared rewrite for this exact post slug and apply it to
  // the preview in one click. Nothing reaches the database until the
  // post itself is saved, and the image count must match exactly.
  const loadPreparedRewrite = useCallback(async () => {
    if (!editor || !postSlug) return;
    const expectedImages = PREPARED_REWRITES[postSlug];
    if (!expectedImages) return;
    setLoadingRewrite(true);
    try {
      const res = await fetch(`/rewrites/${postSlug}.html`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      const images = (html.match(/<img[\s>]/gi) || []).length;
      if (images !== expectedImages) {
        setHtmlNote(`Prepared rewrite NOT loaded: found ${images} images, expected ${expectedImages}. Do not save.`);
        return;
      }
      editor.commands.setContent(html);
      const applied = editor.getHTML();
      const appliedImages = (applied.match(/<img[\s>]/gi) || []).length;
      onChange(applied);
      setHtmlDraft(applied);
      setHtmlNote(
        appliedImages === expectedImages
          ? `Prepared rewrite loaded: ${appliedImages}/${expectedImages} images. Now save the post once, then check it live.`
          : `Editor kept ${appliedImages}/${expectedImages} images. Do not save yet.`
      );
      if (appliedImages === expectedImages) setHtmlMode(false);
    } catch (err) {
      setHtmlNote(`Prepared rewrite failed to load (${err instanceof Error ? err.message : 'unknown error'}). Nothing changed.`);
    } finally {
      setLoadingRewrite(false);
    }
  }, [editor, postSlug, onChange]);

  if (!editor) {
    return null;
  }

  return (
    <div className="border rounded-lg overflow-hidden bg-background">
      <BubbleMenu editor={editor} shouldShow={({ editor }) => editor.isActive('link')}>
        <div className="bg-popover border border-border rounded-lg shadow-lg p-2 flex items-center gap-2 max-w-[400px]">
          {editingLink ? (
            <div className="flex items-center gap-1.5 w-full">
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveLink()}
                placeholder="https://..."
                className="flex-1 text-xs px-2 py-1 border border-input rounded bg-background text-foreground min-w-[180px]"
                autoFocus
              />
              <Button type="button" variant="default" size="sm" onClick={handleSaveLink} className="text-xs h-7 px-2">
                Save
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditingLink(false)} className="text-xs h-7 px-2">
                Cancel
              </Button>
            </div>
          ) : (
            <>
              <span className="text-xs text-muted-foreground truncate max-w-[200px]" title={editor.getAttributes('link').href}>
                {editor.getAttributes('link').href}
              </span>
              <Button type="button" variant="ghost" size="sm" onClick={() => window.open(editor.getAttributes('link').href, '_blank')} className="h-7 w-7 p-0" title="Open link">
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={handleEditLink} className="h-7 w-7 p-0" title="Edit link">
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={handleRemoveLink} className="h-7 w-7 p-0 text-destructive" title="Remove link">
                <Unlink className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
        </div>
      </BubbleMenu>

      <BubbleMenu editor={editor} shouldShow={({ editor }) => editor.isActive('image')}>
        <div className="bg-popover border border-border rounded-lg shadow-lg p-2 flex flex-col gap-2 min-w-[280px] max-w-[420px]">
          {editingImage ? (
            <>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Image URL"
                className="text-xs px-2 py-1 border border-input rounded bg-background text-foreground"
                autoFocus
              />
              <input
                type="text"
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
                placeholder="Alt text"
                className="text-xs px-2 py-1 border border-input rounded bg-background text-foreground"
              />
              <div className="flex items-center gap-1">
                <Button type="button" size="sm" className="text-xs h-7 px-2" onClick={handleSaveImage}>Save</Button>
                <Button type="button" variant="ghost" size="sm" className="text-xs h-7 px-2" onClick={() => setEditingImage(false)}>Cancel</Button>
              </div>
            </>
          ) : resizingImage ? (
            <>
              <p className="text-xs font-medium text-foreground">Resize Image</p>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <label className="text-[10px] text-muted-foreground">Width (px)</label>
                  <input
                    type="number"
                    value={imageWidth}
                    onChange={(e) => setImageWidth(e.target.value)}
                    placeholder="auto"
                    className="w-full text-xs px-2 py-1 border border-input rounded bg-background text-foreground"
                    autoFocus
                  />
                </div>
                <div className="flex-1">
                  <label className="text-[10px] text-muted-foreground">Height (px)</label>
                  <input
                    type="number"
                    value={imageHeight}
                    onChange={(e) => setImageHeight(e.target.value)}
                    placeholder="auto"
                    className="w-full text-xs px-2 py-1 border border-input rounded bg-background text-foreground"
                  />
                </div>
              </div>
              <div className="flex items-center gap-1 flex-wrap">
                <Button type="button" size="sm" className="text-xs h-7 px-2" onClick={handleSaveResize}>Apply</Button>
                <Button type="button" variant="outline" size="sm" className="text-xs h-7 px-2" onClick={() => { setImageWidth('800'); setImageHeight('800'); }}>800×800</Button>
                <Button type="button" variant="outline" size="sm" className="text-xs h-7 px-2" onClick={() => { setImageWidth('1200'); setImageHeight('630'); }}>1200×630</Button>
                <Button type="button" variant="ghost" size="sm" className="text-xs h-7 px-2" onClick={() => setResizingImage(false)}>Cancel</Button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1">
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={handleStartEditImage} title="Edit image URL and alt text">
                <Pencil className="h-3.5 w-3.5 mr-1" />
                Edit
              </Button>
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={handleStartResizeImage} title="Resize image">
                <Maximize2 className="h-3.5 w-3.5 mr-1" />
                Resize
              </Button>
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={handleReplaceImage} title="Replace image file">
                <Upload className="h-3.5 w-3.5 mr-1" />
                Replace
              </Button>
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs text-destructive" onClick={handleRemoveImage} title="Remove image">
                <Trash2 className="h-3.5 w-3.5 mr-1" />
                Remove
              </Button>
            </div>
          )}
        </div>
      </BubbleMenu>

      <div className="border-b p-2 flex flex-wrap gap-1 bg-muted/30">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={editor.isActive('heading', { level: 1 }) ? 'bg-muted' : ''}
        >
          <Heading1 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={editor.isActive('heading', { level: 2 }) ? 'bg-muted' : ''}
        >
          <Heading2 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={editor.isActive('heading', { level: 3 }) ? 'bg-muted' : ''}
        >
          <Heading3 className="h-4 w-4" />
        </Button>

        <div className="w-px h-6 bg-border mx-1 self-center" />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={editor.isActive('bold') ? 'bg-muted' : ''}
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={editor.isActive('italic') ? 'bg-muted' : ''}
        >
          <Italic className="h-4 w-4" />
        </Button>

        <div className="w-px h-6 bg-border mx-1 self-center" />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={editor.isActive('bulletList') ? 'bg-muted' : ''}
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={editor.isActive('orderedList') ? 'bg-muted' : ''}
        >
          <ListOrdered className="h-4 w-4" />
        </Button>

        <div className="w-px h-6 bg-border mx-1 self-center" />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={setLink}
          className={editor.isActive('link') ? 'bg-muted' : ''}
        >
          <LinkIcon className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={addImage}
        >
          <ImageIcon className="h-4 w-4" />
        </Button>

        <div className="w-px h-6 bg-border mx-1 self-center" />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
        >
          <Undo className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
        >
          <Redo className="h-4 w-4" />
        </Button>

        <div className="w-px h-6 bg-border mx-1 self-center" />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => (htmlMode ? setHtmlMode(false) : openHtmlMode())}
          className={htmlMode ? 'bg-muted' : ''}
          title="Paste full HTML body"
        >
          <Code2 className="h-4 w-4" />
          <span className="text-xs ml-1">HTML</span>
        </Button>
      </div>

      {linkBarOpen && (
        <div className="border-b p-2 flex items-center gap-1.5 bg-muted/30">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSaveLinkBar();
              }
              if (e.key === 'Escape') setLinkBarOpen(false);
            }}
            placeholder="https://... (leave empty to remove link)"
            aria-label="Link URL"
            className="flex-1 text-xs px-2 py-1.5 border border-input rounded bg-background text-foreground min-w-[180px]"
            autoFocus
          />
          <Button type="button" variant="default" size="sm" onClick={handleSaveLinkBar} className="text-xs h-7 px-2">
            Save link
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={handleRemoveLinkBar} className="text-xs h-7 px-2 text-destructive">
            Remove
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setLinkBarOpen(false)} className="text-xs h-7 px-2">
            Cancel
          </Button>
        </div>
      )}

      {htmlMode && (
        <div className="border-b p-3 flex flex-col gap-2 bg-muted/30">
          <label className="text-xs font-medium text-foreground" htmlFor="rich-text-html-draft">
            Paste the full prepared HTML body, then apply. Nothing is saved until you save the post.
          </label>
          <textarea
            id="rich-text-html-draft"
            value={htmlDraft}
            onChange={(e) => setHtmlDraft(e.target.value)}
            rows={14}
            spellCheck={false}
            className="w-full text-xs font-mono px-2 py-2 border border-input rounded bg-background text-foreground"
            placeholder="<h2>Quick answer</h2>..."
          />
          <div className="flex items-center gap-2">
            {postSlug && PREPARED_REWRITES[postSlug] && (
              <Button type="button" variant="default" size="sm" className="text-xs h-7 px-2" onClick={loadPreparedRewrite} disabled={loadingRewrite}>
                {loadingRewrite ? 'Loading rewrite…' : `Load prepared rewrite (${PREPARED_REWRITES[postSlug]} images)`}
              </Button>
            )}
            <Button type="button" variant="default" size="sm" className="text-xs h-7 px-2" onClick={applyHtmlDraft}>
              Apply HTML to preview
            </Button>
            <Button type="button" variant="ghost" size="sm" className="text-xs h-7 px-2" onClick={() => setHtmlMode(false)}>
              Cancel
            </Button>
            {htmlNote && <span className="text-xs text-muted-foreground">{htmlNote}</span>}
          </div>
        </div>
      )}
      {!htmlMode && htmlNote && (
        <p className="border-b px-3 py-2 text-xs text-muted-foreground bg-muted/30">{htmlNote}</p>
      )}

      <EditorContent editor={editor} />
    </div>
  );
};

export default RichTextEditor;
