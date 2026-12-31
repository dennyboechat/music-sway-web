export interface RichTextEditorProps {
    id?: string;
    value: string;
    onChange: (content: string) => void;
    className: string;
}