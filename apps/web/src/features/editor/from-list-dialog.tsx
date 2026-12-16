import type { UnknownAction } from '@reduxjs/toolkit'
import { useState } from 'react'

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  Input,
} from '@graphed/ui'
import { useAppDispatch, useAppSelector } from '@/store'
import { importClosed, selectIsImporting } from '@/store/editor'

interface FromListTexts {
  title: string
  description: string
  label: string
  placeholder: string
  cancel: string
  submit: string
}

interface FromListDialogProps<T> {
  texts: FromListTexts
  // The typed text as a list, or undefined when it does not read as one.
  parse: (text: string) => T | undefined
  invalid: () => string
  // The action that replaces the current structure with the typed list.
  load: (parsed: T) => UnknownAction
}

// The dialog behind From keys, From words and From values (K): one text
// field, checked as it is typed, that replaces the structure (undoably).
export function FromListDialog<T>({ texts, parse, invalid, load }: FromListDialogProps<T>) {
  const dispatch = useAppDispatch()
  const open = useAppSelector(selectIsImporting)
  const [text, setText] = useState('')
  const parsed = parse(text)
  const error = text.trim() === '' || parsed ? null : invalid()
  const close = () => dispatch(importClosed())
  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent closeLabel={texts.cancel} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{texts.title}</DialogTitle>
          <DialogDescription>{texts.description}</DialogDescription>
        </DialogHeader>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault()
            if (!parsed) return
            dispatch(load(parsed))
            setText('')
            close()
          }}
        >
          <Field label={texts.label} error={error}>
            {(control) => (
              <Input
                {...control}
                className="font-mono"
                placeholder={texts.placeholder}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            )}
          </Field>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{texts.cancel}</Button>
            </DialogClose>
            <Button type="submit" disabled={!parsed}>
              {texts.submit}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
