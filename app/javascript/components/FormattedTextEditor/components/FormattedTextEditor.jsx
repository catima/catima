import 'es6-shim';
import React, {useState, useEffect, useId} from 'react';
import Translations from '../../Translations/components/Translations';

import Quill from 'quill';
import TableUp, { defaultCustomSelect, TableAlign, TableMenuSelect, TableResizeLine, TableResizeScale, TableSelection, TableVirtualScrollbar } from 'quill-table-up';

let icons = Quill.import('ui/icons');
icons['footnote'] = Translations.messages['catalog_admin.fields.text_option_inputs.add_footnote'];
icons['endnote'] = Translations.messages['catalog_admin.fields.text_option_inputs.add_endnote'];
icons['import_docx'] = Translations.messages['catalog_admin.fields.text_option_inputs.import_docx'];

import "../modules/footnote";
import "../modules/endnote";
import "../modules/linebreak";
import "../modules/tableup";
import Noties from "../modules/noties";

import axios from 'axios';

const Delta = Quill.import('delta');

const FormattedTextEditor = (props) => {
  const {contentRef} = props

  const toolbarOptions = {
    container: [
      [{'header': [false, 1, 2, 3, 4]}],
      ['bold', 'italic', 'underline', 'strike'],
      [{'color': []}, {'background': []}, {'align': []}],
      [{'script': 'sub'}, {'script': 'super'}],
      ['link'],
      [{'list': 'ordered'}, {'list': 'bullet'}],
      [{ [TableUp.toolName]: [] }],
      ['footnote', 'endnote', 'import_docx'],
    ],
    handlers: {
      'import_docx': importDocxCallback(),
    }
  }

  const [noteLabel, setNoteLabel] = useState('')
  const [noteElement, setNoteElement] = useState(null)
  const [noteText, setNoteText] = useState('')
  const [isEditingNote, setIsEditingNote] = useState(false)
  const [importError, setImportError] = useState(null)
  const [footnoteRenderer, setFootnoteRenderer] = useState()
  const [endnoteRenderer, setEndnoteRenderer] = useState()
  const [editor, setEditor] = useState()
  const [noteEditor, setNoteEditor] = useState()
  const uid = `quill-${useId()}`

  useEffect(() => {
    if (document.querySelector(`#${uid}`)) {
      const quill = new Quill(`#${uid}`, {
        modules: {
          clipboard: true,
          toolbar: toolbarOptions,
          ['table-up']: {
            full: true,
            scrollbar: TableVirtualScrollbar,
            align: TableAlign,
            resize: TableResizeLine,
            resizeScale: TableResizeScale,
            customSelect: defaultCustomSelect,
            selection: TableSelection,
            selectionOptions: {
              tableMenu: TableMenuSelect,
            },
          },
        },
        theme: 'snow'
      });

      const handleLineBreak = (event) => {
        if (event.key !== 'Enter' || !event.shiftKey) return;

        // Stop form submission, native insertion, and Quill's Enter handler.
        event.preventDefault();
        event.stopImmediatePropagation();

        const range = quill.getSelection();
        if (!range) return;

        // Update Quill's model and DOM through one Delta operation.
        quill.updateContents(
          new Delta()
            .retain(range.index)
            .delete(range.length)
            .insert({lineBreak: true}),
          Quill.sources.USER
        );

        // Add a second break at a line boundary to provide a caret position.
        const [lineBreak] = quill.getLeaf(range.index + 1);
        if (lineBreak && !lineBreak.next) {
          quill.updateContents(
            new Delta()
              .retain(range.index + 1)
              .insert({lineBreak: true}),
            Quill.sources.USER
          );
        }

        quill.setSelection(range.index + 1, 0, Quill.sources.SILENT);
        quill.focus();
      };

      // Run before Quill's own keydown listener.
      quill.root.addEventListener('keydown', handleLineBreak, true);
      setEditor(quill);

      return () => {
        // Remove the listener when the editor component is unmounted.
        quill.root.removeEventListener('keydown', handleLineBreak, true);
        quill.disable();
      };
    }
  }, [])

  useEffect(() => {
    if (!editor) return
    // Initialize the note editor
    setNoteEditor(new Quill(`#${uid}-noteEditorInstance`, {
      modules: {
        clipboard: true,
        toolbar: {
          container: [
            ['bold', 'italic', 'underline', 'strike'],
            ['link'], [{'list': 'ordered'}, {'list': 'bullet'}],
          ],
        }
      },
      theme: 'snow',
    }))

    setFootnoteRenderer(Noties(
      function () {
        return editor.root.querySelectorAll('.footnote');
      },   // footnotes
      function () {
        return editor.root.querySelectorAll('.footnote span');
      }, // reference nodes
      null  // footnote pane (we don't have any in the editor)
    ))

    setEndnoteRenderer(Noties(
      function () {
        return editor.root.querySelectorAll('.endnote');
      },   // endnotes
      function () {
        return editor.root.querySelectorAll('.endnote span');
      }, // reference nodes
      null,  // endnote pane (we don't have any in the editor)
      function (v) {
        return '[' + v + ']';
      }    // reference formatter
    ))
  }, [editor])

  useEffect(() => {
    if (!noteEditor) return

    editor.clipboard.addMatcher('SPAN', function (node, delta) {
      if (node.classList.contains('footnote')) {
        let noteText = node.innerHTML;
        if (node.hasAttribute('data-note')) noteText = node.getAttribute('data-note');
        delta.ops = [];
        return delta.insert({footnote: noteText});
      }
      return delta;
    });

    editor.clipboard.addMatcher('SPAN', function (node, delta) {
      if (node.classList.contains('endnote')) {
        let noteText = node.innerHTML;
        if (node.hasAttribute('data-note')) noteText = node.getAttribute('data-note');
        delta.ops = [];
        return delta.insert({endnote: noteText});
      }
      return delta;
    });

    const c = _loadContent();
    if (c.format === 'html' && typeof (c.doc) !== 'undefined') {
      editor.setContents(c.doc);
    } else {
      editor.root.innerHTML = c.content;
    }

    editor.on('text-change', function (delta, oldDelta, source) {
      _updateContent();
      renderNotes();
    });

    noteEditor.on('text-change', function (delta, oldDelta, source) {
      setNoteText(noteEditor.root.innerHTML);
    })
  }, [noteEditor])

  useEffect(() => {
    if (!footnoteRenderer || !endnoteRenderer) return

    renderNotes();
  }, [footnoteRenderer, endnoteRenderer])

  function _loadContent() {
    const v = document.getElementById(contentRef).value;
    try {
      return JSON.parse(v);
    } catch (err) {
    }
    return {format: 'html', content: v};
  }

  function _updateContent() {
    const el = document.getElementById(contentRef)

    if (editor.getLength() > 1) {
      el.value = JSON.stringify({
        format: 'html',
        doc: editor.getContents(),
        content: '<p style="display:none;"></p>' +
            _prepareHtmlForSaving(editor.root.innerHTML) +
            '<p style="display:none;"></p>'
      });
    } else {
      el.value = '';
    }
  }

  function _prepareHtmlForSaving(html) {
    const el = document.createElement('div');
    el.innerHTML = html;
    const footnotes = el.querySelectorAll('span.footnote');
    for (let i = 0; i < footnotes.length; i++) {
      footnotes[i].innerHTML = '';
    }
    const endnotes = el.querySelectorAll('span.endnote');
    for (let i = 0; i < endnotes.length; i++) {
      endnotes[i].innerHTML = '';
    }
    return el.innerHTML;
  }

  // Function to trigger the file selection dialog based on a hidden file input
  function importDocxCallback() {
    return function () {
      const el = document.getElementById(`${uid}-fileInput`);
      el.click();
    };
  }

  // Handles the upload of the DOCX to the server
  function _docxUpload() {
    const el = document.getElementById(`${uid}-fileInput`);
    if (el.files.length == 0) return;
    const f = el.files[0];

    // Maximum size of the converted HTML content to avoid Rack error (BYTESIZE_LIMIT).
    // It can be modified with the RACK_QUERY_PARSER_BYTESIZE_LIMIT environment variable.
    const MAX_IMPORT_HTML_BYTES = 1500 * 1024;

    const data = new FormData();
    data.append('docx', f);

    axios.post('/s/docx2html', data)
      .then(function (response) {
        el.value = "";
        let html = response.data.html;
        if (html.length < 1) {
          setImportError(Translations.messages['catalog_admin.fields.text_option_inputs.import_error_not_supported']);
          return;
        }
        if (html.length > MAX_IMPORT_HTML_BYTES) {
          setImportError(Translations.messages['catalog_admin.fields.text_option_inputs.import_error_result_too_large']);
          return;
        }
        setImportError(null);
        const range = editor.getSelection();
        editor.clipboard.dangerouslyPasteHTML(range.index, html);
      })
      .catch(function (err) {
        setImportError(Translations.messages['catalog_admin.fields.text_option_inputs.import_error']);
      })
  }

  function renderNotes() {
    if (!footnoteRenderer || !endnoteRenderer) return
    footnoteRenderer.render();
    const footnotesRefs = document.querySelectorAll('#' + uid + ' span.footnote');
    for (let i = 0; i < footnotesRefs.length; i++) {
      footnotesRefs[i].addEventListener('click', handleFootnoteClick);
    }
    endnoteRenderer.render();
    const endnotesRefs = document.querySelectorAll('#' + uid + ' span.endnote');
    for (let i = 0; i < endnotesRefs.length; i++) {
      endnotesRefs[i].addEventListener('click', handleEndnoteClick);
    }
  }

  // The listeners are set on the note span itself, so currentTarget is the note.
  function handleFootnoteClick(e) {
    editNote(e.currentTarget, Translations.messages['catalog_admin.fields.text_option_inputs.edit_footnote']);
  }

  function handleEndnoteClick(e) {
    editNote(e.currentTarget, Translations.messages['catalog_admin.fields.text_option_inputs.edit_endnote']);
  }

  function editNote(noteEl, lbl) {
    const noteHtml = noteEl.getAttribute('data-note');
    setNoteLabel(lbl);
    setNoteElement(noteEl);
    setNoteText(noteHtml);
    setIsEditingNote(true);
    noteEditor.setText('');
    noteEditor.clipboard.dangerouslyPasteHTML(noteHtml);
  }

  function saveNote(e) {
    e.preventDefault()
    noteElement.setAttribute('data-note', noteText);
    setIsEditingNote(false);
  }

  return (
    <React.Fragment>
      <div className="formattedTextEditor" id={uid + '-editor'}>
        <input id={uid + '-fileInput'} accept="application/vnd.openxmlformats-officedocument.wordprocessingml.document"
               type="file" onChange={_docxUpload} className="hide"/>
        {importError && (
          <div className="alert alert-danger alert-dismissible" role="alert">
            {importError}
            <button type="button" className="btn-close" aria-label="Close" onClick={() => setImportError(null)}></button>
          </div>
        )}
        <div id={uid + '-noteEditor'} className="noteEditor" style={{'display': isEditingNote ? 'block' : 'none'}}>
          <label>{noteLabel}</label><br/>
          <div id={uid + '-noteEditorInstance'}></div>
          <br/>
          <span onClick={saveNote} className="btn btn-sm btn-outline-secondary">
            {Translations.messages['catalog_admin.fields.text_option_inputs.save_note']}
          </span>

        </div>
        <div style={{'display': isEditingNote ? 'none' : 'block'}}>
          <div id={uid}></div>
        </div>
      </div>
    </React.Fragment>
  );
}

export default FormattedTextEditor;
