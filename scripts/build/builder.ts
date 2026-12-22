import consola from 'consola';
import { File } from './index';

export class Builder {
    protected libs: string[] = [];
    protected modules: string[] = [];
    protected headers: string[] = [];
    public appendHeader(content: string): void {
        this.headers.push(content);
    }
    public appendFile(file: File, content: string): void {
        switch (file.emit) {
            case 'lib':
                this.libs.push(content);
                break;
            case 'module':
                this.modules.push(content);
                break;
            default:
                consola.error('Unknown emit kind: ' + file.emit);
        }
    }

    public emit(): string {
        const text = [...this.headers, ...this.modules];
        const globals = `declare global {\n${this.libs.join('\n')}\n}`;
        text.push(globals);
        return text.join('\n');
    }
}
