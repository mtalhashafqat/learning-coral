"use client";

import { toast } from "sonner";
import { Button } from "@lc/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@lc/ui/components/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@lc/ui/components/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@lc/ui/components/field";
import { Input } from "@lc/ui/components/input";

/**
 * Temporary preview of the shared shadcn/ui components on the zinc theme, so the design
 * system can be checked on the deployed placeholder. It sends nothing anywhere.
 * Replaced by the real app shell in a later piece.
 */
export function ComponentPreview() {
  return (
    <Card className="w-full max-w-md text-start">
      <CardHeader>
        <CardTitle>Component preview</CardTitle>
        <CardDescription>shadcn/ui on the zinc theme, light and dark.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="preview-name">Name</FieldLabel>
            <Input id="preview-name" placeholder="Ada Lovelace" autoComplete="off" />
            <FieldDescription>A field with a label, an input and a hint.</FieldDescription>
          </Field>
        </FieldGroup>
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        <Button onClick={() => toast.success("This is a toast.")}>Show a toast</Button>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline">Open a dialog</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>A dialog</DialogTitle>
              <DialogDescription>
                Focus stays inside until you close it with the button or Escape.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button>Close</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Destructive</Button>
      </CardFooter>
    </Card>
  );
}
