import SeoDoctor from '@/components/admin/SeoDoctor';
import ArticleImageStudio from '@/components/admin/ArticleImageStudio';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import AdminLayout from '@/components/AdminLayout';
import RichTextEditor from '@/components/RichTextEditor';
import { resolveImageUrl } from '@/lib/imageResolver';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import {
  useBlogPostById,
  useCreateBlogPost,
  useUpdateBlogPost,
} from '@/hooks/useBlogPosts';
import { useCategories } from '@/hooks/useCategories';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Save, Image as ImageIcon, Upload, Sparkles, Link2, ShoppingBag, Crop } from 'lucide-react';
import AiBlogWriter from '@/components/AiBlogWriter';
import FeaturedImageEditor from '@/components/FeaturedImageEditor';
import PinDescriptionGenerator from '@/components/PinDescriptionGenerator';
import { roomTaxonomy, styleTaxonomy } from '@/data/editorialTaxonomy';

const generateSlug = (title: string) => {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

const AdminBlogEditor = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const isEditing = !!id;
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check for auto-open AI writer from URL params (from trend card)
  const autoOpenAi = searchParams.get('autoOpenAi') === 'true';
  const initialTopic = searchParams.get('topic') || '';
  const initialKeywords = searchParams.get('keywords') || '';

  const { data: existingPost, isLoading: isLoadingPost } = useBlogPostById(id || '');
  const { data: categories } = useCategories();
  const createMutation = useCreateBlogPost();
  const updateMutation = useUpdateBlogPost();

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('');
  const [readTime, setReadTime] = useState('5 min read');
  const [imageUrl, setImageUrl] = useState('');
  const [published, setPublished] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [autoSlug, setAutoSlug] = useState(true);
  const [isAiWriterOpen, setIsAiWriterOpen] = useState(autoOpenAi);
  const [isAddingLinks, setIsAddingLinks] = useState(false);
  const [isEmbeddingProducts, setIsEmbeddingProducts] = useState(false);
  // Auto-insert buttons (Links / Products) rewrite the whole content, so
  // they must be confirmed first — never insert on a single stray click.
  const [pendingAutoInsert, setPendingAutoInsert] = useState<'links' | 'products' | null>(null);
  const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);
  
  // SEO fields
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [targetKeywords, setTargetKeywords] = useState('');
  const [ogImageUrl, setOgImageUrl] = useState('');
  const [room, setRoom] = useState('none');
  const [style, setStyle] = useState('none');
  const [pinterestTitle, setPinterestTitle] = useState('');
  const [pinterestDescription, setPinterestDescription] = useState('');
  const [newsletterCta, setNewsletterCta] = useState('');
  const [isExpanding, setIsExpanding] = useState(false);
  const wordCount = content.replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;

  const handleReexpand = async () => {
    if (!title) { toast({ title: 'Add a title first', variant: 'destructive' }); return; }
    setIsExpanding(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-blog-post', {
        body: { topic: title, keywords: targetKeywords, category, targetWordCount: 2200, existingContent: content },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      if (data.content) setContent(data.content);
      if (data.metaDescription || data.meta_description) setMetaDescription(data.metaDescription || data.meta_description);
      if (data.read_time || data.readTime) setReadTime(data.read_time || data.readTime);
      toast({ title: 'Guide expanded', description: `Now ${data.word_count ?? ''} words. Review, then save.` });
    } catch (e) {
      toast({ title: 'Expansion failed', description: e instanceof Error ? e.message : 'Try again', variant: 'destructive' });
    } finally {
      setIsExpanding(false);
    }
  };

  // Resolve /src/assets/ paths in HTML content so images display in the editor
  const resolveContentImages = (html: string) => {
    return html.replace(
      /src=(['"])(\/?src\/assets\/[^'"\s>]+)\1/g,
      (_match, quote, path) => `src=${quote}${resolveImageUrl(path)}${quote}`
    );
  };

  useEffect(() => {
    if (existingPost) {
      setTitle(existingPost.title);
      setSlug(existingPost.slug);
      setExcerpt(existingPost.excerpt);
      setContent(resolveContentImages(existingPost.content));
      setAuthor(existingPost.author);
      setCategory(existingPost.category);
      setReadTime(existingPost.read_time);
      setImageUrl(existingPost.image_url || '');
      setPublished(existingPost.published);
      setAutoSlug(false);
      // SEO fields
      setMetaTitle((existingPost as any).meta_title || '');
      setMetaDescription((existingPost as any).meta_description || '');
      setTargetKeywords((existingPost as any).target_keywords || '');
      setOgImageUrl((existingPost as any).og_image_url || '');
      setRoom(existingPost.room || 'none');
      setStyle(existingPost.style || 'none');
      setPinterestTitle(existingPost.pinterest_title || '');
      setPinterestDescription(existingPost.pinterest_description || '');
      setNewsletterCta(existingPost.newsletter_cta || '');
    }
  }, [existingPost]);

  useEffect(() => {
    if (autoSlug && title) {
      setSlug(generateSlug(title));
    }
  }, [title, autoSlug]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file type',
        description: 'Please upload an image file.',
        variant: 'destructive',
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Please upload an image smaller than 5MB.',
        variant: 'destructive',
      });
      return;
    }

    setIsUploading(true);

    try {
      // Convert to WebP for better performance
      const webpBlob = await convertToWebP(file);
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.webp`;
      const filePath = `featured/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('blog-images')
        .upload(filePath, webpBlob, { contentType: 'image/webp' });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('blog-images')
        .getPublicUrl(filePath);

      setImageUrl(publicUrl);
      toast({
        title: 'Image uploaded',
        description: 'Image converted to WebP and uploaded successfully.',
      });
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: 'Upload failed',
        description: 'Failed to upload image. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  // Convert image file to WebP format
  const convertToWebP = (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('Canvas context failed')); return; }
        ctx.drawImage(img, 0, 0);
        canvas.toBlob(
          (blob) => blob ? resolve(blob) : reject(new Error('WebP conversion failed')),
          'image/webp',
          0.85
        );
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  };

  const handleContentImageUpload = useCallback((insertImage: (url: string, alt?: string) => void) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        toast({ title: 'Invalid file type', description: 'Please upload an image file.', variant: 'destructive' });
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast({ title: 'File too large', description: 'Max 5MB.', variant: 'destructive' });
        return;
      }

      try {
        const webpBlob = await convertToWebP(file);
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.webp`;
        const filePath = `content/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('blog-images')
          .upload(filePath, webpBlob, { contentType: 'image/webp' });
        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('blog-images')
          .getPublicUrl(filePath);

        insertImage(publicUrl, file.name);
        toast({ title: 'Image inserted', description: 'Image uploaded and added to content.' });
      } catch (error) {
        console.error('Content image upload error:', error);
        toast({ title: 'Upload failed', description: 'Failed to upload image.', variant: 'destructive' });
      }
    };
    input.click();
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title || !slug || !excerpt || !content || !author || !category) {
      toast({
        title: 'Missing fields',
        description: 'Please fill in all required fields.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const postData = {
        title,
        slug,
        excerpt,
        content,
        author,
        category,
        read_time: readTime,
        image_url: imageUrl || null,
        published,
        meta_title: metaTitle || null,
        meta_description: metaDescription || null,
        target_keywords: targetKeywords.trim() || null,
        og_image_url: ogImageUrl || null,
        room: room === 'none' ? null : room,
        style: style === 'none' ? null : style,
        pinterest_title: pinterestTitle || null,
        pinterest_description: pinterestDescription || null,
        newsletter_cta: newsletterCta || null,
      };

      if (isEditing && id) {
        await updateMutation.mutateAsync({ id, ...postData });
        toast({
          title: 'Post updated',
          description: 'Your blog post has been updated successfully.',
        });
      } else {
        await createMutation.mutateAsync(postData);
        toast({
          title: 'Post created',
          description: 'Your blog post has been created successfully.',
        });
      }

      navigate('/admin');
    } catch (error: any) {
      let message = 'Failed to save the post.';
      if (error.message?.includes('duplicate')) {
        message = 'A post with this slug already exists. Please use a different title.';
      }
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    }
  };

  const handleAddInternalLinks = async () => {
    if (!content) {
      toast({ title: 'No content', description: 'Write or generate content first before adding internal links.', variant: 'destructive' });
      return;
    }
    setIsAddingLinks(true);
    try {
      const { data, error } = await supabase.functions.invoke('add-internal-links', {
        body: { content, currentSlug: slug },
      });
      if (error) throw error;
      if (data.error) {
        toast({ title: 'Error', description: data.error, variant: 'destructive' });
        return;
      }
      setContent(data.content);
      toast({
        title: data.linksAdded > 0 ? `${data.linksAdded} internal links added!` : 'No new links needed',
        description: data.linksAdded > 0
          ? 'Internal links have been inserted into your content for better SEO.'
          : data.message || 'The content already has sufficient internal links.',
      });
    } catch (error) {
      console.error('Internal links error:', error);
      toast({ title: 'Error', description: 'Failed to add internal links. Please try again.', variant: 'destructive' });
    } finally {
      setIsAddingLinks(false);
    }
  };

  const handleEmbedProducts = async () => {
    if (!content) {
      toast({ title: 'No content', description: 'Write or generate content first before embedding products.', variant: 'destructive' });
      return;
    }
    setIsEmbeddingProducts(true);
    try {
      const { data, error } = await supabase.functions.invoke('add-internal-links', {
        body: { content, currentSlug: slug, mode: 'products' },
      });
      if (error) throw error;
      if (data.error) {
        toast({ title: 'Error', description: data.error, variant: 'destructive' });
        return;
      }
      setContent(resolveContentImages(data.content));
      toast({
        title: data.productsAdded > 0 ? `${data.productsAdded} products embedded!` : 'No products added',
        description: data.productsAdded > 0
          ? 'Product images and affiliate links have been inserted into your content.'
          : 'No matching products found for this content.',
      });
    } catch (error) {
      console.error('Product embed error:', error);
      toast({ title: 'Error', description: 'Failed to embed products. Please try again.', variant: 'destructive' });
    } finally {
      setIsEmbeddingProducts(false);
    }
  };

  if (isEditing && isLoadingPost) {
    return (
      <AdminLayout>
        <div className="p-8 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <form onSubmit={handleSubmit} className="p-4 sm:p-8 max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => navigate('/admin')}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <h1 className="font-display text-xl sm:text-2xl font-medium">
              {isEditing ? 'Edit Post' : 'New Post'}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full border-accent/30 text-accent hover:bg-accent/10"
              onClick={() => setIsAiWriterOpen(true)}
            >
              <Sparkles className="mr-2 h-4 w-4" />
              AI
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => setPendingAutoInsert('links')}
              disabled={isAddingLinks || !content}
              title="Automatically insert internal links (asks for confirmation first)"
            >
              <Link2 className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">{isAddingLinks ? 'Adding...' : 'Links'}</span>
              <span className="sm:hidden">{isAddingLinks ? '...' : 'Links'}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => setPendingAutoInsert('products')}
              disabled={isEmbeddingProducts || !content}
              title="Automatically embed product links (asks for confirmation first)"
            >
              <ShoppingBag className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">{isEmbeddingProducts ? 'Embedding...' : 'Products'}</span>
              <span className="sm:hidden">{isEmbeddingProducts ? '...' : 'Embed'}</span>
            </Button>
            <div className="flex items-center gap-2">
              <Switch
                id="published"
                checked={published}
                onCheckedChange={setPublished}
              />
              <Label htmlFor="published" className="text-sm">
                {published ? 'Published' : 'Draft'}
              </Label>
            </div>
            <Button
              type="submit"
              size="sm"
              className="rounded-full"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              <Save className="mr-2 h-4 w-4" />
              {createMutation.isPending || updateMutation.isPending
                ? 'Saving...'
                : 'Save'}
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter post title"
              className="text-lg"
            />
          </div>

          {/* Slug */}
          <div className="space-y-2">
            <Label htmlFor="slug">
              Slug *
              <span className="text-muted-foreground text-sm ml-2">
                (URL-friendly identifier)
              </span>
            </Label>
            <Input
              id="slug"
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setAutoSlug(false);
              }}
              placeholder="post-url-slug"
            />
          </div>

          {/* Excerpt */}
          <div className="space-y-2">
            <Label htmlFor="excerpt">Excerpt *</Label>
            <Textarea
              id="excerpt"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Brief summary of the post..."
              rows={2}
            />
          </div>

          {/* Meta row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="author">Author *</Label>
              <Input
                id="author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Author name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories?.map((cat) => (
                    <SelectItem key={cat.id} value={cat.name}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="readTime">Read Time</Label>
              <Input
                id="readTime"
                value={readTime}
                onChange={(e) => setReadTime(e.target.value)}
                placeholder="5 min read"
              />
            </div>
          </div>

          {/* Featured Image */}
          <div className="space-y-2">
            <Label>Featured Image <span className="text-muted-foreground text-sm">(Recommended: 1200×630px)</span></Label>
            <div className="border-2 border-dashed rounded-lg p-6">
              {imageUrl ? (
                <div className="relative">
                  <img
                    src={imageUrl}
                    alt="Featured"
                    className="w-full aspect-[1200/630] object-cover rounded-lg"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      Replace
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setIsImageEditorOpen(true)}
                    >
                      <Crop className="mr-2 h-4 w-4" />
                      Crop / Resize
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <ImageIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">
                    Upload a featured image for your post
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    {isUploading ? 'Uploading...' : 'Upload Image'}
                  </Button>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Or paste an image URL:
            </p>
            <Input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/image.jpg"
            />
          </div>

          {/* Content */}
          <div className="space-y-2">
            <Label>Content *</Label>
            <RichTextEditor content={content} onChange={setContent} onImageUpload={handleContentImageUpload} postSlug={slug} />
          </div>

          <ArticleImageStudio content={content} onChange={setContent} />

          {/* Editorial taxonomy */}
          <div className="border border-border p-6 space-y-4 bg-muted/30">
            <div>
              <h3 className="font-medium text-lg">Editorial organization</h3>
              <p className="text-sm text-muted-foreground">Connect this story to a room and a style guide so readers can discover it from the new hubs.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="room">Room</Label>
                <Select value={room} onValueChange={setRoom}>
                  <SelectTrigger id="room"><SelectValue placeholder="No room" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No room</SelectItem>
                    {roomTaxonomy.map(item => <SelectItem key={item.slug} value={item.slug}>{item.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="style">Style guide</Label>
                <Select value={style} onValueChange={setStyle}>
                  <SelectTrigger id="style"><SelectValue placeholder="No style" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No style</SelectItem>
                    {styleTaxonomy.map(item => <SelectItem key={item.slug} value={item.slug}>{item.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Pinterest Pin Description */}
          <PinDescriptionGenerator
            title={title}
            description={excerpt || content.replace(/<[^>]*>/g, ' ').slice(0, 500)}
            category={category}
            type="blog"
          />

          {/* SEO Section */}
          <div className="border rounded-lg p-6 space-y-4 bg-muted/30">
            <h3 className="font-medium text-lg">SEO Settings</h3>
            <p className="text-sm text-muted-foreground">
              Optimize how this post appears in search engines and social media
            </p>
            
            <div className="space-y-2">
              <Label htmlFor="metaTitle">
                Meta Title
                <span className="text-muted-foreground text-sm ml-2">
                  ({metaTitle.length}/60 characters)
                </span>
              </Label>
              <Input
                id="metaTitle"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="SEO title (defaults to post title)"
                maxLength={60}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pinterestTitle">Pinterest Title <span className="text-muted-foreground text-sm">({pinterestTitle.length}/100)</span></Label>
              <Input id="pinterestTitle" value={pinterestTitle} onChange={(e) => setPinterestTitle(e.target.value)} maxLength={100} placeholder="A save-worthy title for Pinterest" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pinterestDescription">Pinterest Description <span className="text-muted-foreground text-sm">({pinterestDescription.length}/500)</span></Label>
              <Textarea id="pinterestDescription" value={pinterestDescription} onChange={(e) => setPinterestDescription(e.target.value)} maxLength={500} rows={3} placeholder="Describe the idea in a natural, searchable way" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newsletterCta">Newsletter CTA</Label>
              <Input id="newsletterCta" value={newsletterCta} onChange={(e) => setNewsletterCta(e.target.value)} placeholder="Get the Sunday Edit" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="metaDescription">
                Meta Description
                <span className="text-muted-foreground text-sm ml-2">
                  ({metaDescription.length}/160 characters)
                </span>
              </Label>
              <Textarea
                id="metaDescription"
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="SEO description (defaults to excerpt)"
                maxLength={160}
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="targetKeywords">Target Keywords <span className="text-muted-foreground text-sm">(comma separated, main keyword first)</span></Label>
              <Input id="targetKeywords" value={targetKeywords} onChange={(e) => setTargetKeywords(e.target.value)} placeholder="cozy living room ideas, warm living room decor" />
              {(() => {
                const main = targetKeywords.split(',')[0]?.trim().toLowerCase();
                const t = (metaTitle || title).toLowerCase();
                const d = (metaDescription || excerpt).toLowerCase();
                const body = content.replace(/<[^>]*>/g, ' ').toLowerCase();
                const checks = [
                  { ok: (metaTitle || title).length >= 30 && (metaTitle || title).length <= 60, label: 'Title is 30–60 characters' },
                  { ok: (metaDescription || excerpt).length >= 120 && (metaDescription || excerpt).length <= 160, label: 'Description is 120–160 characters' },
                  { ok: !!main && t.includes(main), label: 'Main keyword in title' },
                  { ok: !!main && d.includes(main), label: 'Main keyword in description' },
                  { ok: !!main && body.slice(0, 800).includes(main), label: 'Main keyword in the opening' },
                  { ok: /<h2/i.test(content), label: 'Uses H2 section headings' },
                  { ok: body.split(/\s+/).filter(Boolean).length >= 1200, label: 'At least 1,200 words' },
                  { ok: !!(ogImageUrl || imageUrl), label: 'Has a featured/social image' },
                ];
                const score = Math.round((checks.filter(c => c.ok).length / checks.length) * 100);
                return (
                  <div className="space-y-3 pt-2">
                    <div className="rounded-md border bg-background p-4">
                      <p className="text-xs text-muted-foreground mb-1">Google preview</p>
                      <p className="text-xs text-muted-foreground truncate">isabellehartinteriors › blog › {slug || 'your-post'}</p>
                      <p className="text-primary text-lg leading-snug truncate">{metaTitle || title || 'Your SEO title'}</p>
                      <p className="text-sm text-muted-foreground line-clamp-2">{metaDescription || excerpt || 'Your meta description will appear here.'}</p>
                    </div>
                    <div className={`rounded-md border p-3 text-sm ${wordCount < 1200 ? 'border-destructive/50 bg-destructive/5' : 'bg-background'}`}>
                      <p className="mb-2">
                        <strong>{wordCount}</strong> words{wordCount < 1200 ? ' — too thin to rank. Aim for 1,800+.' : ' — good depth.'}
                      </p>
                      <Button type="button" size="sm" variant={wordCount < 1200 ? 'default' : 'outline'} onClick={handleReexpand} disabled={isExpanding}>
                        <Sparkles className="mr-2 h-4 w-4" />
                        {isExpanding ? 'Expanding (about 1 min)…' : 'Re-expand to Rank #1 Guide'}
                      </Button>
                    </div>
                    <SeoDoctor
                      input={{ title, metaTitle, metaDescription, excerpt, content, slug, targetKeywords, imageUrl: ogImageUrl || imageUrl }}
                      onTreat={(t) => {
                        if (t.meta_title) setMetaTitle(t.meta_title);
                        if (t.meta_description) setMetaDescription(t.meta_description);
                        if (t.excerpt) setExcerpt(t.excerpt);
                        if (t.content) setContent(t.content);
                      }}
                    />
                    <a href="/sitemap.xml" target="_blank" rel="noopener" className="inline-block text-xs underline text-muted-foreground">View sitemap.xml</a>
                  </div>
                );
              })()}
            </div>

            <div className="space-y-2">
              <Label htmlFor="ogImageUrl">Open Graph Image URL</Label>
              <Input
                id="ogImageUrl"
                value={ogImageUrl}
                onChange={(e) => setOgImageUrl(e.target.value)}
                placeholder="Social sharing image (defaults to featured image)"
              />
              <p className="text-xs text-muted-foreground">
                Recommended: 1200x630px for optimal social media display
              </p>
            </div>
          </div>
        </div>

        <AiBlogWriter
          isOpen={isAiWriterOpen}
          onClose={() => setIsAiWriterOpen(false)}
          categories={categories || []}
          initialTopic={isEditing ? title : initialTopic}
          initialKeywords={isEditing ? (metaDescription ? metaDescription.split(/[,.]/).slice(0, 3).map(s => s.trim()).filter(Boolean).join(', ') : '') : initialKeywords}
          initialCategory={isEditing ? category : ''}
          onGenerated={(data) => {
            setTitle(data.title);
            setSlug(data.slug);
            setAutoSlug(false);
            setExcerpt(data.excerpt);
            setContent(resolveContentImages(data.content));
            setMetaTitle(data.meta_title);
            setMetaDescription(data.meta_description);
            setReadTime(data.read_time);
            if (data.category) setCategory(data.category);
            if (data.room) setRoom(data.room);
            if (data.style) setStyle(data.style);
            if (data.pinterest_title) setPinterestTitle(data.pinterest_title);
            if (data.pinterest_description) setPinterestDescription(data.pinterest_description);
            if (data.newsletter_cta) setNewsletterCta(data.newsletter_cta);
            if (data.image_url) {
              setImageUrl(data.image_url);
              setOgImageUrl(data.image_url);
            }
          }}
        />

        {imageUrl && (
          <FeaturedImageEditor
            isOpen={isImageEditorOpen}
            onClose={() => setIsImageEditorOpen(false)}
            imageUrl={imageUrl}
            onSave={async (blob) => {
              try {
                const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.webp`;
                const filePath = `featured/${fileName}`;
                const { error } = await supabase.storage
                  .from('blog-images')
                  .upload(filePath, blob, { contentType: 'image/webp' });
                if (error) throw error;
                const { data: { publicUrl } } = supabase.storage
                  .from('blog-images')
                  .getPublicUrl(filePath);
                setImageUrl(publicUrl);
                setOgImageUrl(publicUrl);
                toast({ title: 'Image saved', description: 'Cropped image uploaded successfully.' });
              } catch (err) {
                console.error(err);
                toast({ title: 'Save failed', description: 'Could not upload cropped image.', variant: 'destructive' });
              }
            }}
          />
        )}
      </form>

      <AlertDialog
        open={pendingAutoInsert !== null}
        onOpenChange={(open) => { if (!open) setPendingAutoInsert(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAutoInsert === 'products'
                ? 'Automatically embed product links?'
                : 'Automatically insert internal links?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              This rewrites the post content in the editor and inserts links
              automatically. Nothing is saved until you press Save, and you
              can leave without saving to discard it. Only continue if you
              meant to auto-insert links into this post.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const action = pendingAutoInsert;
                setPendingAutoInsert(null);
                if (action === 'products') {
                  void handleEmbedProducts();
                } else if (action === 'links') {
                  void handleAddInternalLinks();
                }
              }}
            >
              Yes, insert automatically
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default AdminBlogEditor;
