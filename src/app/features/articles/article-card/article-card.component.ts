import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Article } from '../../../core/models/models';
import { AuthService } from '../../../core/services/auth.service';

@Component({ standalone: false,
  selector: 'app-article-card',
  templateUrl: './article-card.component.html',
  styleUrls: ['./article-card.component.css']
})
export class ArticleCardComponent {
  @Input() article!: Article;
  @Input() index = 0;
  @Output() edit = new EventEmitter<Article>();
  @Output() delete = new EventEmitter<Article>();

  deleting = false;

  constructor(private authService: AuthService) {}

  get isOwner(): boolean {
    return this.authService.currentUser?.id === this.article.authorId;
  }

  get readTime(): number {
    const words = this.article.content.split(/\s+/).length;
    return Math.max(1, Math.round(words / 200));
  }

  onEdit(): void {
    this.edit.emit(this.article);
  }

  onDelete(): void {
    if (confirm(`Delete "${this.article.title}"?`)) {
      this.deleting = true;
      this.delete.emit(this.article);
    }
  }
}
