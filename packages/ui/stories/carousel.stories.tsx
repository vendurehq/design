import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from '../src/components/atoms/carousel.tsx';

const meta = {
  title: 'Atoms/Data Display/Carousel',
  component: Carousel,
  tags: ['autodocs'],
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<typeof meta>;

const slides = [
  { title: 'Slide 1', color: 'bg-primary/10' },
  { title: 'Slide 2', color: 'bg-secondary/30' },
  { title: 'Slide 3', color: 'bg-muted' },
  { title: 'Slide 4', color: 'bg-primary/10' },
  { title: 'Slide 5', color: 'bg-secondary/30' },
];

export const Default: Story = {
  render: () => (
    <div className="mx-auto w-full max-w-xs">
      <Carousel>
        <CarouselContent>
          {slides.map((slide, index) => (
            <CarouselItem key={index}>
              <div
                className={`${slide.color} flex aspect-square items-center justify-center rounded-lg border`}
              >
                <span className="text-2xl font-semibold">{slide.title}</span>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const next = canvas.getByRole('button', { name: 'Next slide' });
    await waitFor(() => expect(next).toBeEnabled());
    next.focus();
    const [first, second] = canvas.getAllByRole('group');
    if (!first || !second) throw new Error('Missing carousel slides');
    const start = first.getBoundingClientRect().left;
    await userEvent.keyboard('{ArrowRight}');
    await expect(second.getBoundingClientRect().left).toBeCloseTo(start, 0);
    await userEvent.keyboard('{ArrowLeft}');
    await expect(first.getBoundingClientRect().left).toBeCloseTo(start, 0);
  },
};
