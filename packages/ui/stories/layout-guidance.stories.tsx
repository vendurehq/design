import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { Button } from '../src/components/atoms/button.tsx';
import { Card, CardContent, CardHeader, CardTitle } from '../src/components/atoms/card.tsx';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '../src/components/atoms/field.tsx';
import { Input } from '../src/components/atoms/input.tsx';
import { Inline } from '../src/components/molecules/inline.tsx';
import { Inset } from '../src/components/molecules/inset.tsx';
import { Stack, type StackProps } from '../src/components/molecules/stack.tsx';
import { Surface } from '../src/components/molecules/surface.tsx';
import { Text } from '../src/components/molecules/text.tsx';

/**
 * Guidance, not props. When a layout primitive (Stack, Inline, Grid, Spacer,
 * Inset, Text, Surface) is the right tool, when a component keeps its own
 * layout, and which step of the scale to pick. For the API, see the stories of
 * each primitive.
 */
const meta = {
  title: 'Molecules/Layout/Guidance',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Section({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <section className="mb-10">
      <h2 className="mb-1 text-lg font-semibold tracking-tight">{title}</h2>
      {intro ? <p className="text-muted-foreground mb-4 max-w-2xl text-sm">{intro}</p> : null}
      {children}
    </section>
  );
}

function Example({
  verdict,
  caption,
  children,
}: {
  verdict: 'do' | 'dont';
  caption: string;
  children: ReactNode;
}) {
  const isDo = verdict === 'do';
  return (
    <div className="rounded-lg border p-4">
      <p
        className={`mb-3 text-xs font-semibold uppercase tracking-wide ${
          isDo ? 'text-success-subtle-foreground' : 'text-destructive-subtle-foreground'
        }`}
      >
        {isDo ? 'Do' : "Don't"}
      </p>
      {children}
      <p className="text-muted-foreground mt-3 text-sm">{caption}</p>
    </div>
  );
}

const STEPS: { step: NonNullable<StackProps['gap']>; size: string; use: string }[] = [
  { step: 'none', size: '0', use: 'Parts that share an edge or draw their own space.' },
  { step: 'tight', size: '4px', use: 'A line and the line that explains it.' },
  { step: 'control', size: '8px', use: 'Buttons and other controls side by side.' },
  { step: 'item', size: '12px', use: 'Controls and the hint or note that belongs to them.' },
  { step: 'field', size: '16px', use: 'A picture and its column, or blocks of one topic.' },
  { step: 'group', size: '24px', use: 'Groups of components.' },
  { step: 'section', size: '32px', use: 'Sections of a page.' },
];

export const BetweenComponents: Story = {
  name: '1 · Between components',
  render: () => (
    <div className="text-foreground max-w-4xl p-1">
      <Section
        title="The primitives own the space between components"
        intro="A column is a Stack, a row is an Inline, equal columns are a Grid, and a Spacer pushes what follows to the end of a row. Do not build them from a div with flex, grid and gap classes."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Example
            verdict="do"
            caption="An Inline of actions inside a Stack: each gap says how close the parts belong."
          >
            <Stack gap="item" align="start">
              <Inline>
                <Button variant="outline" size="sm">
                  Change picture
                </Button>
                <Button variant="ghost" size="sm">
                  Remove
                </Button>
              </Inline>
              <Text as="p" variant="caption" subdued>
                JPG or PNG, up to 2 MB.
              </Text>
            </Stack>
          </Example>
          <Example
            verdict="dont"
            caption="Margins on the children: each call site picks its own space, and it stays behind when a child goes."
          >
            <div>
              <Button variant="outline" size="sm" className="mr-2.5">
                Change picture
              </Button>
              <Button variant="ghost" size="sm">
                Remove
              </Button>
              <p className="text-muted-foreground mt-1.5 text-xs">JPG or PNG, up to 2 MB.</p>
            </div>
          </Example>
        </div>
      </Section>
    </div>
  ),
};

export const ComponentLayout: Story = {
  name: '2 · Components keep their layout',
  render: () => (
    <div className="text-foreground max-w-4xl p-1">
      <Section
        title="A component with its own parts lays them out itself"
        intro="Form fields go in Field and FieldGroup, a titled panel is a Card, a page title and its actions are a PageHeader, dialog actions go in DialogFooter. Use the primitives around these components, not in their place."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Example
            verdict="do"
            caption="FieldGroup and Field set the label, hint and field spacing of the form."
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="guidance-name">Name</FieldLabel>
                <Input id="guidance-name" />
                <FieldDescription>Shown to customers.</FieldDescription>
              </Field>
            </FieldGroup>
          </Example>
          <Example
            verdict="dont"
            caption="A Stack as a form field: the label loses its style and the spacing is not the form's."
          >
            <Stack gap="control">
              <label htmlFor="guidance-name-stack">Name</label>
              <Input id="guidance-name-stack" />
              <Text as="p" subdued>
                Shown to customers.
              </Text>
            </Stack>
          </Example>
          <Example verdict="do" caption="A panel with a title and content is a Card.">
            <Card>
              <CardHeader>
                <CardTitle>Shipping</CardTitle>
              </CardHeader>
              <CardContent>No carrier is connected yet.</CardContent>
            </Card>
          </Example>
          <Example
            verdict="dont"
            caption="A Card rebuilt from Surface, Inset and Text: its title and padding drift from every other panel."
          >
            <Surface level="raised" bordered>
              <Inset>
                <Stack gap="item">
                  <Text as="h3" variant="heading">
                    Shipping
                  </Text>
                  <Text as="p">No carrier is connected yet.</Text>
                </Stack>
              </Inset>
            </Surface>
          </Example>
        </div>
      </Section>
    </div>
  ),
};

export const ChoosingAStep: Story = {
  name: '3 · Choosing a step',
  render: () => (
    <div className="text-foreground max-w-4xl p-1">
      <Section
        title="Pick the step by what the parts are to each other"
        intro="The same names set the gap of Stack, Inline and Grid and the padding of Inset. Stack, Grid and Inset start at field, Inline at control. There is no other value and no className."
      >
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="text-muted-foreground border-b text-xs uppercase tracking-wide">
                <th className="p-3 font-medium">Step</th>
                <th className="p-3 font-medium">Size</th>
                <th className="p-3 font-medium">Between</th>
                <th className="p-3 font-medium">Example</th>
              </tr>
            </thead>
            <tbody>
              {STEPS.map(({ step, size, use }) => (
                <tr key={step} className="border-b align-middle last:border-0">
                  <td className="p-3 font-mono text-xs">{step}</td>
                  <td className="text-muted-foreground p-3 text-xs">{size}</td>
                  <td className="text-muted-foreground p-3 text-xs">{use}</td>
                  <td className="p-3">
                    <Inline gap={step}>
                      <span className="bg-muted size-6 rounded" />
                      <span className="bg-muted size-6 rounded" />
                    </Inline>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  ),
};
