import { Component, input } from '@angular/core';

interface StatsCardData {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: string;
  iconColor?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

@Component({
  selector: 'app-stats-card',
  imports: [],
  templateUrl: './stats-card.html',
  styleUrl: './stats-card.css',
})
export class StatsCard {
  data = input.required<StatsCardData>();
  animationDelay = input<string>('0s');
  size = input<'small' | 'medium' | 'large'>('medium');

  getIconClasses() {
    const baseClasses = 'p-3 rounded-xl shadow-md';
    const iconColor = this.data().iconColor || 'blue';
    return `${baseClasses} bg-linear-to-r from-${iconColor}-400 to-${iconColor}-500`;
  }

  getCardClasses() {
    const baseClasses =
      'bg-white rounded-2xl shadow-lg border border-gray-100 p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 animate-slideUp';

    switch (this.size()) {
      case 'small':
        return `${baseClasses} p-4`;
      case 'large':
        return `${baseClasses} p-8`;
      default:
        return baseClasses;
    }
  }

  getValueClasses() {
    const baseClasses = 'font-bold text-transparent bg-linear-to-r';
    const iconColor = this.data().iconColor || 'blue';

    switch (this.size()) {
      case 'small':
        return `${baseClasses} from-${iconColor}-600 to-${iconColor}-600 bg-clip-text text-xl`;
      case 'large':
        return `${baseClasses} from-${iconColor}-600 to-${iconColor}-600 bg-clip-text text-4xl`;
      default:
        return `${baseClasses} from-${iconColor}-600 to-${iconColor}-600 bg-clip-text text-3xl`;
    }
  }

  getTrendClasses() {
    return this.data().trend?.isPositive ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50';
  }
}
