import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ArticleService } from '../../../core/services/article.service';
import { AuthService } from '../../../core/services/auth.service';
import { Article } from '../../../core/models/models';

@Component({ standalone: false,
  selector: 'app-article-editor',
  templateUrl: './article-editor.component.html',
  styleUrls: ['./article-editor.component.css']
})
export class ArticleEditorComponent implements OnInit {
  editorForm: FormGroup;
  isEditMode = false;
  loading = false;
  loadingArticle = false;
  errorMessage = '';
  successMessage = '';
  notOwner = false;
  articleId: number | null = null;

  private originalCreatedAt = '';

  constructor(
    private fb: FormBuilder,
    private articleService: ArticleService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {
    this.editorForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      content: ['', [Validators.required, Validators.minLength(20)]]
    });
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.articleId = +id;
      this.loadArticle(this.articleId);
    }
  }

  loadArticle(id: number): void {
    this.loadingArticle = true;
    this.errorMessage = '';
    this.articleService.getById(id).subscribe({
      next: (article) => {
        this.loadingArticle = false;
        if (article.authorId !== this.authService.currentUser?.id) {
          this.notOwner = true;
          this.cdr.detectChanges();
          return;
        }
        this.originalCreatedAt = article.createdAt;
        this.editorForm.patchValue({ title: article.title, content: article.content });
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loadingArticle = false;
        this.errorMessage = err.message;
        this.cdr.detectChanges();
      }
    });
  }

  isInvalid(field: string): boolean {
    const ctrl = this.editorForm.get(field);
    return !!(ctrl?.invalid && ctrl.touched);
  }

  onSubmit(): void {
    if (this.editorForm.invalid) {
      this.editorForm.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';
    const currentUser = this.authService.currentUser!;
    const now = new Date().toISOString();
    const { title, content } = this.editorForm.value;

    if (this.isEditMode && this.articleId) {
      const updated: Article = {
        id: this.articleId, title, content,
        authorId: currentUser.id, authorName: currentUser.username,
        createdAt: this.originalCreatedAt || now,
        updatedAt: now
      };
      this.articleService.update(this.articleId, updated).subscribe({
        next: () => {
          this.loading = false;
          this.successMessage = 'Story updated!';
          this.cdr.detectChanges();
          setTimeout(() => this.router.navigate(['/articles']), 1200);
        },
        error: (err) => {
          this.loading = false;
          this.errorMessage = err.message;
          this.cdr.detectChanges();
        }
      });
    } else {
      const newArticle: Omit<Article, 'id'> = {
        title, content,
        authorId: currentUser.id, authorName: currentUser.username,
        createdAt: now, updatedAt: now
      };
      this.articleService.create(newArticle).subscribe({
        next: () => {
          this.loading = false;
          this.successMessage = 'Story published!';
          this.cdr.detectChanges();
          setTimeout(() => this.router.navigate(['/articles']), 1200);
        },
        error: (err) => {
          this.loading = false;
          this.errorMessage = err.message;
          this.cdr.detectChanges();
        }
      });
    }
  }
}