import { Pipe, PipeTransform } from '@angular/core';

/** `mens-shirts` becomes `Mens shirts`. */
@Pipe({ name: 'categoryName' })
export class CategoryNamePipe implements PipeTransform {
  transform(slug: string): string {
    const words = slug.replaceAll('-', ' ');
    return words.charAt(0).toUpperCase() + words.slice(1);
  }
}
